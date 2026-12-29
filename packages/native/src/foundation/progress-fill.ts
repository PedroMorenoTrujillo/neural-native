import { DestroyRef, Directive, InjectionToken, effect, inject, input, signal } from '@angular/core';
import { Animated, Easing } from '@ng-native/components/animations';
import { Accessibility } from '@ng-native/device';
import { NEU_THEME, NEU_LIGHT_TOKENS } from './index.js';
import { neuMotionDuration } from './motion.js';

// The web renderer does not forward the browser's preference to Accessibility.
// Share one listener per injector and keep the native build independent of DOM types.
interface MotionQuery {
  readonly matches: boolean;
  addEventListener?(event: 'change', listener: () => void): void;
  removeEventListener?(event: 'change', listener: () => void): void;
}
const browserMotion = new InjectionToken('progress reduced motion', {
  providedIn: 'root',
  factory: () => {
    const host = globalThis as { matchMedia?: (query: string) => MotionQuery };
    const query = host.matchMedia?.('(prefers-reduced-motion: reduce)');
    const reduced = signal(query?.matches ?? false);
    if (query) {
      const update = () => reduced.set(query.matches);
      query.addEventListener?.('change', update);
      inject(DestroyRef).onDestroy(() => query.removeEventListener?.('change', update));
    }
    return reduced.asReadonly();
  },
});

@Directive({ selector: 'view[neuProgressFill]', exportAs: 'neuProgressFill' })
export class NeuProgressFillDirective {
  readonly neuProgressFill = input.required<number>();
  private readonly progress = new Animated.Value(0);
  private readonly accessibility = inject(Accessibility);
  private readonly theme = inject(NEU_THEME, { optional: true });
  readonly style: { width: ReturnType<InstanceType<typeof Animated.Value>['interpolate']> } = {
    width: this.progress.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }),
  };

  constructor() {
    const reduced = inject(browserMotion);
    let initial = true;
    effect(onCleanup => {
      const percent = this.neuProgressFill();
      const duration = neuMotionDuration(this.theme?.().duration ?? NEU_LIGHT_TOKENS.duration, true);
      const immediate = this.accessibility.reduceMotion() || reduced();
      if (initial || !duration || immediate) {
        initial = false;
        this.progress.setValue(percent);
        return;
      }
      // A reversal starts at the displayed width, not the previous target.
      const animation = Animated.timing(this.progress, {
        toValue: percent, duration, easing: Easing.out(Easing.cubic),
        useNativeDriver: false, isInteraction: false,
      });
      animation.start();
      onCleanup(() => animation.stop());
    });
  }
}
