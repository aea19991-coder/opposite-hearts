"""Местный сервер для проверки веб-версии:  python3 site_server.py папка_сайта порт /приставка папка_обмена

Отдаёт сайт только на этом компьютере. Управляют им файлы в папке обмена:
  phase  что отвечать странице на вопрос, какой сейчас этап
  off    пока этот файл есть, сайт «пропал»: соединение обрывается без ответа, как будто нет интернета
  log.txt  сюда складываются строки, которые присылает страница (/__say?текст)
"""
import http.server
import mimetypes
import os
import socket
import sys
import urllib.parse

SITE, PORT, PREFIX, BOX = os.path.realpath(sys.argv[1]), int(sys.argv[2]), sys.argv[3].rstrip('/') + '/', sys.argv[4]
mimetypes.add_type('application/manifest+json', '.webmanifest')
mimetypes.add_type('text/javascript', '.js')


class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    def answer(self, code, kind, body):
        self.send_response(code)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'max-age=600' if code == 200 and not kind.startswith('text/plain') else 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path, _, query = self.path.partition('?')
        path = urllib.parse.unquote(path)
        if path == '/__say':
            with open(os.path.join(BOX, 'log.txt'), 'a', encoding='utf-8') as f:
                f.write(urllib.parse.unquote(query) + '\n')
            return self.answer(200, 'text/plain; charset=utf-8', b'ok')
        if path == '/__phase':
            try:
                with open(os.path.join(BOX, 'phase'), encoding='utf-8') as f:
                    return self.answer(200, 'text/plain; charset=utf-8', f.read().strip().encode())
            except OSError:
                return self.answer(200, 'text/plain; charset=utf-8', b'')
        if os.path.exists(os.path.join(BOX, 'off')):
            self.close_connection = True
            try:
                self.connection.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
            return None
        if path + '/' == PREFIX:
            self.send_response(301)
            self.send_header('Location', PREFIX)
            self.send_header('Content-Length', '0')
            return self.end_headers()
        file = os.path.realpath(os.path.join(SITE, path[len(PREFIX):] or 'index.html')) if path.startswith(PREFIX) else ''
        if not file.startswith(SITE + os.sep) or not os.path.isfile(file):
            return self.answer(404, 'text/plain; charset=utf-8', b'no such file')
        with open(file, 'rb') as f:
            body = f.read()
        kind = mimetypes.guess_type(file)[0] or 'application/octet-stream'
        return self.answer(200, kind + ('; charset=utf-8' if kind.startswith('text/') else ''), body)


class Server(http.server.ThreadingHTTPServer):
    def handle_error(self, request, client_address):
        """Браузер вправе оборвать загрузку на середине, в журнале это не ошибка"""
        if not isinstance(sys.exc_info()[1], ConnectionError):
            super().handle_error(request, client_address)


Server(('127.0.0.1', PORT), Handler).serve_forever()
