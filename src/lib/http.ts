import 'server-only';
import { NextResponse } from 'next/server';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const bad = (message: string) => new HttpError(400, message);

/** Wraps a route handler: JSON result on success, `{ error }` with a status on failure. */
export function route<P = Record<string, string>>(
  fn: (req: Request, params: P) => Promise<unknown>,
) {
  return async (req: Request, ctx: { params: Promise<P> }) => {
    try {
      const params = ctx?.params ? await ctx.params : ({} as P);
      return NextResponse.json(await fn(req, params));
    } catch (e) {
      if (e instanceof HttpError) {
        return NextResponse.json({ error: e.message }, { status: e.status });
      }
      console.error(e);
      return NextResponse.json(
        { error: 'Something went wrong on the server. Please try again.' },
        { status: 500 },
      );
    }
  };
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw bad('Invalid request body.');
  }
}

/** Multipart requests carry a JSON `data` field plus optional `file` / `files` entries. */
export async function readForm<T = Record<string, unknown>>(
  req: Request,
): Promise<{ data: T; file: File | null; files: File[] }> {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw bad('Invalid form submission.');
  }
  let data = {} as T;
  const raw = form.get('data');
  if (typeof raw === 'string' && raw) {
    try {
      data = JSON.parse(raw) as T;
    } catch {
      throw bad('Invalid form data.');
    }
  }
  const isFile = (v: FormDataEntryValue | null): v is File =>
    !!v && typeof v !== 'string' && v.size > 0;
  const single = form.get('file');
  const files = form.getAll('files').filter(isFile);
  return { data, file: isFile(single) ? single : null, files };
}

export function str(v: unknown): string {
  return v == null ? '' : String(v).trim();
}
