/**
 * Request/response types of Vercel's Node.js runtime, declared locally.
 *
 * The `@vercel/node` package was only used for these two types, yet it pulled
 * in an old toolchain (undici 5, path-to-regexp 6, ajv...) that carried every
 * remaining `npm audit` alert. The Node runtime itself is provided by Vercel at
 * deploy time and does not depend on this package. Shape copied from
 * @vercel/node 5.x `dist/index.d.ts`, with `unknown` instead of `any`.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';

export type VercelRequest = IncomingMessage & {
  query: { [key: string]: string | string[] };
  cookies: { [key: string]: string };
  body: unknown;
};

export type VercelResponse = ServerResponse & {
  send: (body: unknown) => VercelResponse;
  json: (jsonBody: unknown) => VercelResponse;
  status: (statusCode: number) => VercelResponse;
  redirect: (statusOrUrl: string | number, url?: string) => VercelResponse;
};
