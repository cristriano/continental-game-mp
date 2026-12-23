import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

// Visible error boundary: if the app fails, we SEE the error instead of
// a blank screen (which is what a silent render crash looks like).
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("App error:", error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, fontFamily: "monospace", color: "#f87171", background: "#1a0a0a", minHeight: "100vh", whiteSpace: "pre-wrap", fontSize: 13 }}>
          <h2 style={{ color: "#fca5a5" }}>Erro na aplicação</h2>
          <div>{String(this.state.error?.stack || this.state.error)}</div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
