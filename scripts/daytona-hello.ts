// Smoke test: create a Daytona sandbox, run Hello World inside it, then delete it.
import { Daytona } from '@daytona/sdk'

/** Python program executed inside the sandbox. */
const HELLO_WORLD_CODE = 'print("Hello, World!")'

/**
 * Creates a sandbox, runs the Hello World program, and always cleans up.
 * @returns Resolves once the sandbox has been deleted.
 */
const main = async (): Promise<void> => {
  // Fail early with a helpful message instead of an opaque auth error
  if (!process.env.DAYTONA_API_KEY) {
    throw new Error(
      'DAYTONA_API_KEY is not set. Create one at https://app.daytona.io/dashboard/keys',
    )
  }

  // Client reads DAYTONA_API_KEY from the environment
  const daytona = new Daytona()
  const sandbox = await daytona.v0.create({ language: 'python' })
  console.log(`Created sandbox ${sandbox.id}`)

  try {
    const response = await sandbox.process.codeRun(HELLO_WORLD_CODE)
    if (response.exitCode !== 0) {
      throw new Error(`Code failed (exit ${response.exitCode}): ${response.result}`)
    }
    console.log(`Sandbox output: ${response.result.trim()}`)
  } finally {
    // Delete even on failure so we never leak a running sandbox
    await sandbox.delete(60, true)
    console.log('Sandbox deleted')
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
