import { spawn } from 'child_process';
import path from 'path';
import { app } from 'electron';
import fs from 'fs';

let mcPath = '';

if (app.isPackaged) {
  mcPath = path.join(process.resourcesPath, 'bin', 'mc.exe');
} else {
  // In development, we are in dist-electron/main/
  mcPath = path.join(__dirname, '../../resources/bin/mc.exe');
}

// Ensure mc.exe exists
if (!fs.existsSync(mcPath)) {
  console.error(`mc.exe not found at ${mcPath}`);
}

export interface McResult {
  status: 'success' | 'error';
  data?: any;
  message?: string;
}

export function runMcCommand(args: string[]): Promise<McResult> {
  return new Promise((resolve) => {
    console.log(`Running command: ${mcPath} ${args.join(' ')}`);
    // Force JSON output for parsing
    const process = spawn(mcPath, [...args, '--json']);
    let output = '';
    let errorOutput = '';

    process.stdout.on('data', (data) => {
      output += data.toString();
    });

    process.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    process.on('close', (code) => {
      if (code !== 0) {
        // Try to parse error output if it's JSON, otherwise return raw text
        try {
           const errJson = JSON.parse(errorOutput || output);
           resolve({ status: 'error', message: errJson.error?.message || errJson.message || errorOutput || 'Unknown error' });
        } catch (e) {
           resolve({ status: 'error', message: errorOutput || output || 'Command failed with exit code ' + code });
        }
      } else {
        try {
            // mc --json output can be multiple JSON objects separated by newlines
            // We need to parse each line and return an array or single object
            const lines = output.trim().split('\n').filter(line => line.trim() !== '');
            if (lines.length === 0) {
                resolve({ status: 'success', data: null });
                return;
            }
            
            const results = lines.map(line => {
                try {
                    return JSON.parse(line);
                } catch (e) {
                    return { raw: line };
                }
            });

            // If single result, return it directly? Or always array?
            // For list commands, array is better. For single commands, object is better.
            // Let's return array for consistency if multiple lines, or object if one.
            // Actually, always returning the raw parsed data is most flexible.
            resolve({ status: 'success', data: results.length === 1 ? results[0] : results });
        } catch (e) {
            resolve({ status: 'error', message: 'Failed to parse JSON output: ' + (e as Error).message });
        }
      }
    });
    
    process.on('error', (err) => {
        resolve({ status: 'error', message: 'Failed to spawn process: ' + err.message });
    });
  });
}

export async function getVersion(): Promise<McResult> {
    return runMcCommand(['--version']);
}
