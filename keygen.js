import crypto from 'crypto';
import fs from 'fs';
import readline from 'readline';

// ==========================================
// 🛡️ IRONCORE License Key Generator
// ==========================================

// Configuration
const ALGORITHM = 'aes-256-cbc';

// IMPORTANT: This passphrase must be kept secret and MUST exactly match 
// the passphrase/salt used in your Tauri Rust backend for derivation.
const SECRET_PASSPHRASE = 'VIGOR_GYM_MASTER_ENCRYPTION_KEY_2026'; 

// Derive a secure 32-byte key (256 bits) from the passphrase using SHA-256.
// This ensures the key is exactly the length required by aes-256-cbc.
const KEY = crypto.createHash('sha256').update(SECRET_PASSPHRASE).digest();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log("=========================================");
console.log("   🛡️ IRONCORE License Key Generator  ");
console.log("=========================================\n");

rl.question('Please enter the customer\'s HWID: ', (hwid) => {
  if (!hwid.trim()) {
    console.error('❌ Error: HWID cannot be empty.');
    rl.close();
    process.exit(1);
  }

  try {
    // 1. Generate a random 16-byte Initialization Vector (IV) for uniqueness.
    // Even if two customers have the exact same HWID, the generated key will look completely different.
    const iv = crypto.randomBytes(16);
    
    // 2. Initialize the AES-256-CBC cipher with the 32-byte key and 16-byte IV
    const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
    
    // 3. Encrypt the HWID (or any other payload like JSON with expiry dates)
    let encrypted = cipher.update(hwid.trim(), 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    // 4. Combine IV and encrypted data into a single string.
    // Format: "iv_in_hex:ciphertext_in_hex" so Rust can easily split and decrypt.
    const licenseKey = `${iv.toString('hex')}:${encrypted}`;
    
    // 5. Write the result to license.key
    fs.writeFileSync('license.key', licenseKey, 'utf8');
    
    console.log('\n✅ Success! License securely generated.');
    console.log('📄 Saved to file : ./license.key');
    console.log('🔐 Output Format : [IV]:[Ciphertext]');
    console.log(`🔑 Generated Key : ${licenseKey}\n`);
    console.log('📌 Instruction: Send the "license.key" file to your customer.');
    
  } catch (err) {
    console.error('\n❌ Encryption failed:', err.message);
  }

  rl.close();
});
