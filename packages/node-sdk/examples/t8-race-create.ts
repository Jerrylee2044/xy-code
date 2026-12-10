import { createXYCodeHarness, type XYCodeHarness } from '@xy-code/xy-code-sdk';

const workDir = process.argv[2]!;
const homeDir = process.argv[3]!;
const sessionId = process.argv[4]!;

const identity: any = { productName: 'xy-code-cli', version: '0.0.1-test', platform: 'xy_code_cli' };
const harnessA = createXYCodeHarness({ identity, homeDir });
const harnessB = createXYCodeHarness({ identity, homeDir });

async function run(label: string, h: XYCodeHarness): Promise<void> {
  try {
    const s = await h.createSession({ workDir, id: sessionId, model: 'xy-code/xycode-for-coding' });
    console.log(JSON.stringify({ label, ok: true, id: s.id, dir: s.summary?.sessionDir }));
  } catch (error: any) {
    console.log(JSON.stringify({ label, ok: false, msg: String(error.message ?? error), code: error.code ?? error.cause?.code }));
  } finally {
    await h.close();
  }
}

await Promise.all([run('A', harnessA), run('B', harnessB)]);
