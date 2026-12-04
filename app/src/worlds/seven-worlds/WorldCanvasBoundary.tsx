import { Component, type ReactNode } from 'react';

export class WorldCanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="status" className="grid h-full place-content-center p-6 text-center text-sm">
        3D rendering is unavailable in this browser. You can still use the movement controls, local map and missions.
      </div>
    );
  }
}
