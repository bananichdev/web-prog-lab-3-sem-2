export default function appSrc(express, bodyParser, createReadStream, crypto, http) {
  const app = express();
  const login = 'panindv';

  app.use(bodyParser.urlencoded({ extended: false }));
  app.use(bodyParser.text({ type: '*/*' }));

  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Access-Control-Allow-Headers, Content-Type, x-author, ngrok-skip-browser-warning');

    if (req.method === 'OPTIONS') {
      res.end();
      return;
    }

    if (req.path !== '/' && !req.path.endsWith('/')) {
      const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
      res.redirect(301, req.path + '/' + query);
      return;
    }

    next();
  });

  app.all('/login/', (req, res) => {
    res.type('text/plain').send(login);
  });

  app.all('/code/', (req, res) => {
    res.type('text/plain');
    createReadStream(import.meta.url.substring(7)).pipe(res);
  });

  app.all('/sha1/:input/', (req, res) => {
    const hash = crypto.createHash('sha1').update(req.params.input).digest('hex');
    res.type('text/plain').send(hash);
  });

  app.get('/req/', (req, res) => {
    const addr = req.query.addr;
    sendResource(addr, res, http);
  });

  app.post('/req/', (req, res) => {
    const addr = typeof req.body === 'string' ? new URLSearchParams(req.body).get('addr') : req.body.addr;
    sendResource(addr, res, http);
  });

  app.all(/.*/, (req, res) => {
    res.type('text/plain').send(login);
  });

  return app;
}

function sendResource(addr, res, http) {
  if (!addr) {
    res.status(400).type('text/plain').send('');
    return;
  }

  if (addr.startsWith('http://')) {
    http.get(addr, response => {
      res.type('text/plain');
      response.on('data', chunk => {
        res.write(chunk);
      });
      response.on('end', () => {
        res.end();
      });
    }).on('error', () => {
      res.status(500).type('text/plain').send('');
    });
    return;
  }

  if (addr.startsWith('https://')) {
    fetch(addr)
      .then(response => response.text())
      .then(text => {
        res.type('text/plain').send(text);
      })
      .catch(() => {
        res.status(500).type('text/plain').send('');
      });
    return;
  }

  res.status(400).type('text/plain').send('');
}
