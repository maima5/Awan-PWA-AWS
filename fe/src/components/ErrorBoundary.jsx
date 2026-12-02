import { Component } from 'react'

// Mencegah layar putih kosong: error render tampil sebagai pesan yang bisa dibaca.
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="content">
        <div className="card empty" role="alert">
          <p>Terjadi kesalahan saat menampilkan halaman.</p>
          <pre style={{ marginTop: 8, fontSize: 10, whiteSpace: 'pre-wrap' }}>
            {String(this.state.error.message || this.state.error)}
          </pre>
          <button className="link-btn" onClick={() => window.location.reload()}>
            Muat ulang
          </button>
        </div>
      </div>
    )
  }
}
