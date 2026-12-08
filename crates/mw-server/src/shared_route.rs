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
