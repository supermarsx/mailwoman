//! Shallow cloning for Axum Route boundaries only, not a general backpressure layer.
//! Axum's Route already reports ready and uses an owned service per request.
//! Keep that behavior while making boxed route clones shallow between layers.
use std::{
    sync::Arc,
    task::{Context, Poll},
};
use tower::{Layer, Service, ServiceExt, util::Oneshot};

#[derive(Clone, Copy, Debug, Default)]
#[cfg_attr(feature = "load-test-fixtures", allow(dead_code))] // load-test builds use trace::NamedRouteLayer
pub(crate) struct SharedRouteLayer;
pub(crate) struct SharedRoute<S> {
    inner: Arc<S>,
    /// Load-test builds only: the wrapped middleware's type name, recorded by
    /// [`trace`] when a test asks for the order the layers ran in.
    #[cfg(feature = "load-test-fixtures")]
    name: &'static str,
}

/// Wrap one existing root middleware without changing tuple layer ordering.
/// Use only where Axum already provides its always-ready Route boundary.
#[cfg(not(feature = "load-test-fixtures"))]
pub(crate) fn wrap<L>(layer: L) -> (SharedRouteLayer, L) {
    (SharedRouteLayer, layer)
}
/// Load-test builds: the same wrapping, carrying the middleware's type name.
#[cfg(feature = "load-test-fixtures")]
pub(crate) fn wrap<L>(layer: L) -> (trace::NamedRouteLayer, L) {
    (trace::NamedRouteLayer(std::any::type_name::<L>()), layer)
}
/// [`wrap`] for a middleware that acts on few requests (t121-p2). `applies`
/// says whether the middleware acts on a request; when it does not, the request
/// goes straight to the inner service, without entering the middleware (no
/// boxed future, no `Next`). `applies` must be the middleware's own early-return
/// test: each such middleware calls the same `applies` function for its early
/// return, so the two cannot disagree. The layer keeps its place in the order
/// and still appears in the load-test layer trace under its own name.
#[cfg(not(feature = "load-test-fixtures"))]
#[allow(dead_code)] // also compiled into tests/shared_route_probe.rs, which uses only `wrap`
pub(crate) fn wrap_bypass<L, P>(applies: P, layer: L) -> (SharedRouteLayer, BypassLayer<L, P>) {
    (SharedRouteLayer, BypassLayer { layer, applies })
}
/// Load-test builds: the same, traced under the wrapped middleware's name.
#[cfg(feature = "load-test-fixtures")]
#[allow(dead_code)]
pub(crate) fn wrap_bypass<L, P>(
    applies: P,
    layer: L,
) -> (trace::NamedRouteLayer, BypassLayer<L, P>) {
    (
        trace::NamedRouteLayer(std::any::type_name::<L>()),
        BypassLayer { layer, applies },
    )
}

/// See [`wrap_bypass`].
#[derive(Clone)]
#[allow(dead_code)]
pub(crate) struct BypassLayer<L, P> {
    layer: L,
    applies: P,
}
impl<L, P, S> Layer<S> for BypassLayer<L, P>
where
    L: Layer<S>,
    S: Clone,
    P: Clone,
{
    type Service = Bypass<L::Service, S, P>;
    fn layer(&self, inner: S) -> Self::Service {
        Bypass {
            middleware: self.layer.layer(inner.clone()),
            inner,
            applies: self.applies.clone(),
        }
    }
}
/// The middleware `M` over `S`, and `S` itself for requests `M` does not act on.
#[derive(Clone)]
#[allow(dead_code)]
pub(crate) struct Bypass<M, S, P> {
    middleware: M,
    inner: S,
    applies: P,
}
impl<M, S, P, Request> Service<Request> for Bypass<M, S, P>
where
    M: Service<Request>,
    S: Service<Request, Response = M::Response, Error = M::Error>,
    P: Fn(&Request) -> bool,
{
    type Response = M::Response;
    type Error = M::Error;
    type Future = futures_util::future::Either<M::Future, S::Future>;
    fn poll_ready(&mut self, cx: &mut Context<'_>) -> Poll<Result<(), Self::Error>> {
        // Both are Axum route boundaries (always ready); either may be called.
        match self.middleware.poll_ready(cx) {
            Poll::Ready(Ok(())) => self.inner.poll_ready(cx),
            other => other,
        }
    }
    fn call(&mut self, request: Request) -> Self::Future {
        if (self.applies)(&request) {
            futures_util::future::Either::Left(self.middleware.call(request))
        } else {
            futures_util::future::Either::Right(self.inner.call(request))
        }
    }
}

impl<S> Clone for SharedRoute<S> {
    fn clone(&self) -> Self {
        Self {
            inner: Arc::clone(&self.inner),
            #[cfg(feature = "load-test-fixtures")]
            name: self.name,
        }
    }
}
impl<S> Layer<S> for SharedRouteLayer {
    type Service = SharedRoute<S>;
    fn layer(&self, service: S) -> Self::Service {
        SharedRoute {
            inner: Arc::new(service),
            #[cfg(feature = "load-test-fixtures")]
            name: "",
        }
    }
}
impl<S, Request> Service<Request> for SharedRoute<S>
where
    S: Service<Request> + Clone,
{
    type Response = S::Response;
    type Error = S::Error;
    type Future = Oneshot<S, Request>;
    fn poll_ready(&mut self, _: &mut Context<'_>) -> Poll<Result<(), Self::Error>> {
        // This is exactly Axum Route's existing readiness boundary. Oneshot
        // polls the actual per-request service before invoking its call.
        Poll::Ready(Ok(()))
    }
    fn call(&mut self, request: Request) -> Self::Future {
        #[cfg(feature = "load-test-fixtures")]
        trace::push(self.name);
        self.inner.as_ref().clone().oneshot(request)
    }
}

/// Load-test builds only: the order in which the wrapped middleware layers are
/// entered for one request. Nothing is recorded outside [`trace::record`].
#[cfg(feature = "load-test-fixtures")]
pub mod trace {
    use super::SharedRoute;
    use std::{cell::RefCell, future::Future, sync::Arc};
    use tower::Layer;

    #[derive(Clone, Copy, Debug)]
    pub(crate) struct NamedRouteLayer(pub(crate) &'static str);
    impl<S> Layer<S> for NamedRouteLayer {
        type Service = SharedRoute<S>;
        fn layer(&self, service: S) -> Self::Service {
            SharedRoute {
                inner: Arc::new(service),
                name: self.0,
            }
        }
    }

    tokio::task_local! { static TRACE: RefCell<Vec<&'static str>>; }

    pub(crate) fn push(name: &'static str) {
        if name.is_empty() {
            return;
        }
        let _ = TRACE.try_with(|entries| entries.borrow_mut().push(name));
    }

    /// Run `future` (one request through the router, in this task) and return
    /// its output with the type names of the layers it entered, outermost first.
    pub async fn record<F: Future>(future: F) -> (F::Output, Vec<&'static str>) {
        TRACE
            .scope(RefCell::new(Vec::new()), async move {
                let output = future.await;
                (output, TRACE.with(|entries| entries.take()))
            })
            .await
    }
}

#[cfg(test)]
mod bypass_tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering};

    /// A request the predicate rejects reaches the inner service without the
    /// middleware; one it accepts goes through the middleware (t121-p2).
    #[tokio::test]
    async fn the_middleware_runs_only_for_requests_it_applies_to() {
        static ENTERED: AtomicUsize = AtomicUsize::new(0);
        let inner =
            tower::service_fn(|n: u32| async move { Ok::<u32, std::convert::Infallible>(n * 10) });
        let middleware = tower::layer::layer_fn(
            |inner: tower::util::BoxCloneService<u32, u32, std::convert::Infallible>| {
                tower::util::BoxCloneService::new(tower::service_fn(move |n: u32| {
                    ENTERED.fetch_add(1, Ordering::Relaxed);
                    let mut inner = inner.clone();
                    async move { inner.call(n).await.map(|v| v + 1) }
                }))
            },
        );
        let inner = tower::util::BoxCloneService::new(inner);
        let service = BypassLayer {
            layer: middleware,
            applies: |n: &u32| *n % 2 == 1,
        }
        .layer(inner);
        assert_eq!(service.clone().oneshot(2).await.unwrap(), 20);
        assert_eq!(ENTERED.load(Ordering::Relaxed), 0);
        assert_eq!(service.clone().oneshot(3).await.unwrap(), 31);
        assert_eq!(ENTERED.load(Ordering::Relaxed), 1);
    }
}
