import { Component, type ReactNode } from "react";

// A WebGL failure (lost context, driver bug) must not break the page:
// the body map falls back to the 2D diagram
export class SceneBoundary extends Component<
  { fallback: ReactNode; onError?: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
