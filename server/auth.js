import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from './models.js';
import { login, registration } from './domain.js';
import { problem } from './http.js';

const cookie = 'wasteloop_session';
const maxAge = 2 * 60 * 60 * 1000;
const issuer = 'wasteloop';
const dummyHash = bcrypt.hashSync('invalid login placeholder', 12);

export function authRoutes(router, secret, secure, limiter) {
  const options = { httpOnly: true, sameSite: 'lax', secure, path: '/' };

  async function sessionForToken(token) {
    let decoded;
    try {
      decoded = jwt.verify(token, secret, { issuer, algorithms: ['HS256'] });
    } catch {
      throw problem(401, 'Sign in to continue.');
    }
    if (typeof decoded.sub !== 'string' || !/^[a-f0-9]{24}$/.test(decoded.sub)) {
      throw problem(401, 'Sign in to continue.');
    }
    const user = await User.findById(decoded.sub);
    if (!user) throw problem(401, 'Sign in to continue.');
    return { user, expiresAt: decoded.exp * 1000 };
  }

  const profile = ({ id, name, email, city, role }) => ({ id, name, email, city, role });
  function session(res, user, status = 200) {
    const token = jwt.sign({}, secret, { issuer, subject: user.id, expiresIn: '2h', algorithm: 'HS256' });
    res.cookie(cookie, token, { ...options, maxAge }).status(status).json(profile(user));
  }

  async function requireUser(req, res, next) {
    ({ user: req.user } = await sessionForToken(req.cookies[cookie]));
    next();
  }

  router.post('/auth/register', limiter, async (req, res) => {
    const { password, ...details } = registration.parse(req.body);
    const user = await User.create({ ...details, passwordHash: await bcrypt.hash(password, 12) });
    session(res, user, 201);
  });

  router.post('/auth/login', limiter, async (req, res) => {
    const { email, password } = login.parse(req.body);
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!(await bcrypt.compare(password, user?.passwordHash ?? dummyHash)) || !user) {
      throw problem(401, 'The email or password is incorrect.');
    }
    session(res, user);
  });

  router.post('/auth/logout', (req, res) => res.clearCookie(cookie, options).sendStatus(204));
  router.get('/auth/me', requireUser, (req, res) => res.json(profile(req.user)));

  return { requireUser, sessionForToken, cookie };
}
