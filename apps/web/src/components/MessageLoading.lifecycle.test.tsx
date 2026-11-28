import {afterEach,expect,it,vi} from 'vitest';
import {render,screen,cleanup} from '@solidjs/testing-library';
import {createSignal} from 'solid-js';
import {MessageLoading} from './MessageLoading.tsx';

afterEach(()=>{cleanup();vi.useRealTimers();});

it.each(['skeleton','indicator'])('cancels a pending %s when preparation finishes before its configured delay',variant=>{
 vi.useFakeTimers();const [preparing,setPreparing]=createSignal(true),shown=vi.fn();
 render(()=><MessageLoading variant={variant} delayMs={80} active={preparing()} onVisible={shown}/>);
 vi.advanceTimersByTime(33);setPreparing(false);vi.advanceTimersByTime(200);
 const surface=screen.getByTestId(variant==='skeleton'?'viewer-loading':'inline-loading');
 expect(surface).toHaveAttribute('data-visible','false');expect(shown).not.toHaveBeenCalled();
});

it.each(['skeleton','indicator'])('allows an already-visible %s to stay stable until the body is presented',variant=>{
 vi.useFakeTimers();const [preparing,setPreparing]=createSignal(true),[pinned,setPinned]=createSignal(false);
 render(()=><MessageLoading variant={variant} delayMs={80} active={preparing()||pinned()} onVisible={()=>setPinned(true)}/>);
 vi.advanceTimersByTime(81);expect(pinned()).toBe(true);setPreparing(false);vi.advanceTimersByTime(500);
 expect(screen.getByTestId(variant==='skeleton'?'viewer-loading':'inline-loading')).toHaveAttribute('data-visible','true');
});
