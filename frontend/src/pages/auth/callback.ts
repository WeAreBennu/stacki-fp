// The old PKCE landing page. Email links now go to /auth/confirm; a link sent
// before that change cannot be completed here, so ask for a new one.

import type { APIRoute } from 'astro';
import { LINK_INVALID, loginPathFor } from '@/lib/auth/signInRefusal';

export const prerender = false;

export const GET: APIRoute = ({ redirect }) => redirect(loginPathFor(LINK_INVALID));
