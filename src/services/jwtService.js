import { createHmac, timingSafeEqual } from 'node:crypto';

const JWT_HEADER = {
  alg: 'HS256',
  typ: 'JWT',
};

function base64urlEncode(value) {
  return Buffer.from(value).toString('base64url');
}

function base64urlDecode(value) {
  return Buffer.from(value, 'base64url').toString('utf8');
}

function parseExpiresIn(value) {
  const matched = /^(\d+)([smhd])$/.exec(value);

  if (!matched) {
    throw new Error(`Unsupported expiresIn format: ${value}`);
  }

  const amount = Number(matched[1]);
  const unit = matched[2];
  const multiplier = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60,
  }[unit];

  return amount * multiplier;
}

function sign(payload, secret, expiresIn) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const body = {
    ...payload,
    iat: issuedAt,
    exp: issuedAt + parseExpiresIn(expiresIn),
  };
  const encodedHeader = base64urlEncode(JSON.stringify(JWT_HEADER));
  const encodedPayload = base64urlEncode(JSON.stringify(body));
  const unsignedToken = `${encodedHeader}.${encodedPayload}`;
  const signature = createHmac('sha256', secret)
    .update(unsignedToken)
    .digest('base64url');

  return `${unsignedToken}.${signature}`;
}

function verify(token, secret) {
  try {
    const [encodedHeader, encodedPayload, signature] = token.split('.');

    if (!encodedHeader || !encodedPayload || !signature) {
      return null;
    }

    const expectedSignature = createHmac('sha256', secret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest('base64url');

    const actualBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSignature);

    if (
      actualBuffer.length !== expectedBuffer.length
      || !timingSafeEqual(actualBuffer, expectedBuffer)
    ) {
      return null;
    }

    const header = JSON.parse(base64urlDecode(encodedHeader));

    if (header.alg !== JWT_HEADER.alg || header.typ !== JWT_HEADER.typ) {
      return null;
    }

    const payload = JSON.parse(base64urlDecode(encodedPayload));

    if (
      typeof payload.exp !== 'number'
      || payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return payload;
  } catch (error) {
    return null;
  }
}

function generateAccessToken(user) {
  return sign(user, process.env.JWT_ACCESS_SECRET, '5s');
}

function generateRefreshToken(user) {
  return sign(user, process.env.JWT_REFRESH_SECRET, '30s');
}

function validateAccessToken(token) {
  return verify(token, process.env.JWT_ACCESS_SECRET);
}

function validateRefreshToken(token) {
  return verify(token, process.env.JWT_REFRESH_SECRET);
}

export const jwtService = {
  generateAccessToken,
  generateRefreshToken,
  validateAccessToken,
  validateRefreshToken,
};
