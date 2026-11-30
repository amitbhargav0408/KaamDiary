"""Local server for KaamDiary.
localhost is a secure context, so the browser allows the microphone.
COOP/COEP headers enable cross-origin isolation, so Whisper (onnxruntime-web) can use multiple threads.
Run: python serve.py   then open http://localhost:8765
"""
import functools, http.server, os

PORT = 8765
HERE = os.path.dirname(os.path.abspath(__file__))

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "credentialless")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

if __name__ == "__main__":
    print(f"KaamDiary: http://localhost:{PORT}")
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(Handler, directory=HERE)).serve_forever()
