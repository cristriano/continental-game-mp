import React from "react";

// Shared production ErrorBoundary (E12).
//
// Catches render/lifecycle errors anywhere in the tree below and shows a
// production-appropriate fallback instead of a blank screen. In development
// builds the error details are rendered to help debugging; in production only
// a friendly PT message and a reload action are shown (no stack traces).
//
// Styling is inline on purpose: the fallback must render even if the CSS
// bundle failed to load, and Phase 0 adds no product CSS.
export default class ErrorBoundary extends React.Component {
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

  handleReload = () => {
    window.location.reload();
  };

  render() {
    const { error } = this.state;
    if (error) {
      return (
        <div
          role="alert"
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
            padding: 24,
            background: "#010809",
            color: "#e8f0ef",
            fontFamily: "system-ui, sans-serif",
            textAlign: "center",
          }}
        >
          <h1 style={{ margin: 0, fontSize: 22 }}>Algo correu mal</h1>
          <p style={{ margin: 0, maxWidth: 420, lineHeight: 1.5 }}>
            A aplicação encontrou um erro inesperado. Recarrega a página para continuares a jogar.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            style={{
              padding: "10px 22px",
              fontSize: 16,
              borderRadius: 8,
              border: "1px solid #2dd4bf",
              background: "#0f2e2b",
              color: "#5eead4",
              cursor: "pointer",
            }}
          >
            Recarregar
          </button>
          {import.meta.env.DEV && (
            <pre
              style={{
                maxWidth: "90vw",
                overflow: "auto",
                textAlign: "left",
                fontSize: 12,
                color: "#f87171",
                background: "#1a0a0a",
                padding: 12,
                borderRadius: 8,
                whiteSpace: "pre-wrap",
              }}
            >
              {String(error?.stack || error)}
            </pre>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}
