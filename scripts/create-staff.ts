/**
 * Local Admin Staff Provisioning CLI for Manage Salle v2 ("Dar El Fête")
 *
 * Works on the 100% FREE Firebase Spark plan (no Blaze Cloud Functions needed).
 * Prerequisites (local environment ONLY — NEVER commit keys or secrets):
 *   1. npm install -D firebase-admin tsx   (or run via npx tsx)
 *   2. Set GOOGLE_APPLICATION_CREDENTIALS=/path/outside-repo/firebase-service-account.json
 *   3. Set SUPABASE_URL=https://<project-ref>.supabase.co
 *   4. Set SUPABASE_SECRET_KEY=<service-role-or-secret-key>
 *
 * Usage (interactive masked password prompt):
 *   npx tsx scripts/create-staff.ts \
 *     --email owner@darelfete.tn \
 *     --name "Karim Mansouri" \
 *     --role admin \
 *     --lang fr
 *
 * Options:
 *   --password-stdin    Read the password from stdin instead of an interactive prompt
 *   --update-existing   Explicitly update an existing Firebase user (resets password,
 *                       sets emailVerified=true, revokes refresh tokens, updates claims)
 */

import { createClient } from '@supabase/supabase-js';

type AppRole = 'admin' | 'reception' | 'accountant';
type AppLang = 'fr' | 'ar';

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return undefined;
  return process.argv[idx + 1];
}

function hasFlag(flag: string): boolean {
  return process.argv.includes(flag);
}

async function readPasswordFromStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  }
  return Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, '');
}

async function promptPasswordMasked(promptText: string): Promise<string> {
  if (!process.stdin.isTTY) {
    throw new Error(
      'Cannot prompt interactively on a non-TTY stdin. Pass --password-stdin instead.'
    );
  }

  return new Promise<string>((resolve, reject) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    let password = '';
    const wasRaw = stdin.isRaw;

    stdout.write(promptText);
    stdin.setEncoding('utf8');
    stdin.setRawMode(true);
    stdin.resume();

    const cleanup = () => {
      stdin.removeListener('data', onData);
      stdin.setRawMode(Boolean(wasRaw));
      stdin.pause();
    };

    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n' || ch === '\u0004') {
          cleanup();
          stdout.write('\n');
          resolve(password);
          return;
        }
        if (ch === '\u0003') {
          cleanup();
          stdout.write('\n');
          reject(new Error('Password prompt cancelled by user.'));
          return;
        }
        if (ch === '\u007f' || ch === '\b') {
          if (password.length > 0) {
            password = password.slice(0, -1);
          }
          continue;
        }
        password += ch;
      }
    };

    stdin.on('data', onData);
  });
}

async function main() {
  if (hasFlag('--password') || process.argv.some((a) => a.startsWith('--password='))) {
    console.error(
      'Error: --password is disabled because CLI arguments expose secrets in process listings and shell history.'
    );
    console.error('Use the masked interactive prompt or pass --password-stdin instead.');
    process.exit(1);
  }

  const email = getArg('--email')?.trim();
  const fullName = getArg('--name')?.trim();
  const role = getArg('--role') as AppRole | undefined;
  const lang = (getArg('--lang') ?? 'fr') as AppLang;
  const updateExisting = hasFlag('--update-existing');
  const useStdin = hasFlag('--password-stdin');

  if (!email || !fullName || !role) {
    console.error(
      'Usage: npx tsx scripts/create-staff.ts --email <email> --name "<full name>" --role <admin|reception|accountant> [--lang <fr|ar>] [--password-stdin] [--update-existing]'
    );
    process.exit(1);
  }

  if (!['admin', 'reception', 'accountant'].includes(role)) {
    console.error('Invalid --role. Allowed values: admin, reception, accountant.');
    process.exit(1);
  }

  if (!['fr', 'ar'].includes(lang)) {
    console.error('Invalid --lang. Allowed values: fr, ar.');
    process.exit(1);
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !supabaseSecretKey || !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.error(
      'Missing required environment variables: GOOGLE_APPLICATION_CREDENTIALS, SUPABASE_URL, SUPABASE_SECRET_KEY'
    );
    process.exit(1);
  }

  const password = useStdin
    ? await readPasswordFromStdin()
    : await promptPasswordMasked(`Enter password for ${email}: `);

  if (!password || password.length < 8) {
    console.error('Password must be at least 8 characters.');
    process.exit(1);
  }

  // Dynamically import firebase-admin so frontend builds do not require it in dependencies
  const { initializeApp, applicationDefault } = await import('firebase-admin/app');
  const { getAuth } = await import('firebase-admin/auth');

  initializeApp({ credential: applicationDefault() });
  const firebaseAuth = getAuth();

  let userRecord;
  try {
    userRecord = await firebaseAuth.getUserByEmail(email);
    if (!updateExisting) {
      console.error(
        `Refusing to promote pre-existing Firebase account for ${email} (uid=${userRecord.uid}).`
      );
      console.error(
        'If this is an intentional update, re-run with --update-existing (resets password, marks emailVerified=true, revokes refresh tokens, and updates claims).'
      );
      process.exit(1);
    }

    userRecord = await firebaseAuth.updateUser(userRecord.uid, {
      password,
      displayName: fullName,
      emailVerified: true,
    });
    await firebaseAuth.revokeRefreshTokens(userRecord.uid);
    console.log(
      `Updated existing Firebase user for ${email} (uid=${userRecord.uid}), verified email, and revoked refresh tokens.`
    );
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code !== 'auth/user-not-found') {
      throw err;
    }

    userRecord = await firebaseAuth.createUser({
      email,
      password,
      displayName: fullName,
      emailVerified: true,
    });
    console.log(`Created Firebase user for ${email} (uid=${userRecord.uid})`);
  }

  // Mandatory Supabase Third-Party Auth claim: role = 'authenticated'
  await firebaseAuth.setCustomUserClaims(userRecord.uid, {
    role: 'authenticated',
    app_role: role,
  });
  console.log(`Assigned custom claims { role: 'authenticated', app_role: '${role}' }`);

  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error } = await supabase.from('staff_profiles').upsert(
    {
      firebase_uid: userRecord.uid,
      full_name: fullName,
      email,
      app_role: role,
      preferred_lang: lang,
      is_active: true,
    },
    { onConflict: 'firebase_uid' }
  );

  if (error) {
    console.error('Failed to upsert public.staff_profiles:', error.message);
    process.exit(1);
  }

  console.log(`Successfully provisioned staff profile: ${fullName} <${email}> [${role}, ${lang}]`);
  console.log('Note: If the user is currently signed in, they must sign out and sign in again to refresh their JWT.');
}

main().catch((err) => {
  console.error('Provisioning failed:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
