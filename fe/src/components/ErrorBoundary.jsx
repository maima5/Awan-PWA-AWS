import { Component } from 'react'
import Button from './ui/Button.jsx'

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
        <div className="card empty-state" role="alert">
          <p>Terjadi kesalahan saat menampilkan halaman.</p>
          <p className="small">{String(this.state.error.message || this.state.error)}</p>
          <Button variant="link" onClick={() => window.location.reload()}>Muat ulang</Button>
        </div>
      </div>
    )
  }
}
