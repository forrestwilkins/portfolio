import { NextFunction, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

export const getBearerToken = (authorization: string | undefined) =>
  /^Bearer (\S+)$/i.exec(authorization ?? '')?.[1];

class AuthService {
  generateToken() {
    return uuidv4();
  }

  // TODO: Implement addTokenToLocals once more routes are added
  async addTokenToLocals(req: Request, res: Response, next: NextFunction) {
    const token = getBearerToken(req.headers.authorization);
    if (!token) {
      throw new Error('Invalid bearer token');
    }

    res.locals.token = token;
    next();
  }
}

const authService = new AuthService();
export default authService;
