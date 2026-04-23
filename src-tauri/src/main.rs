#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

use sha2::{Sha256, Digest};
use std::fs;
use std::process::Command;
use tauri::Manager;
// Import crypto packages for AES decryption
use aes::cipher::{block_padding::Pkcs7, BlockDecryptMut, KeyIvInit};

type Aes256CbcDec = cbc::Decryptor<aes::Aes256>;

const SECRET_PASSPHRASE: &str = "VIGOR_GYM_MASTER_ENCRYPTION_KEY_2026";

// 1. استخراج الـ Hardware ID (UUID للوحة الأم) وتشفيره باستخدام SHA-256
fn get_device_id() -> String {
    #[cfg(target_os = "windows")]
    {
        let output = Command::new("wmic")
            .args(["csproduct", "get", "uuid"])
            .output()
            .expect("Failed to execute wmic command");

        let result = String::from_utf8_lossy(&output.stdout);
        let uuid = result.lines().nth(1).unwrap_or("UNKNOWN_HWID").trim();
        uuid.to_string()
    }
    #[cfg(not(target_os = "windows"))]
    {
        "a1b2c3d4-web-mock-hwid-5678".to_string()
    }
}

// دالة فحص الرخصة عند بداية تشغيل التطبيق
fn check_license(app: &tauri::AppHandle) -> bool {
    let mut path = match app.path_resolver().app_local_data_dir() {
        Some(dir) => dir,
        None => return false,
    };
    path.push("license.key");

    if let Ok(content) = fs::read_to_string(&path) {
        return verify_license_logic(content.trim().to_string());
    }
    false
}

// الدالة الأساسية لفك التشفير وفحص الترخيص 
fn verify_license_logic(key_content: String) -> bool {
    let parts: Vec<&str> = key_content.split(':').collect();
    if parts.len() != 2 {
        return false;
    }
    
    let iv_hex = parts[0];
    let cipher_hex = parts[1];

    let iv = match hex::decode(iv_hex) {
        Ok(v) => v,
        Err(_) => return false,
    };
    
    let ciphertext = match hex::decode(cipher_hex) {
        Ok(v) => v,
        Err(_) => return false,
    };

    // إنتاج الـ 32-byte key من الباسورد (مطابق لما في سكربت Node.js)
    let mut hasher = Sha256::new();
    hasher.update(SECRET_PASSPHRASE.as_bytes());
    let key = hasher.finalize();

    // فك التشفير
    let mut buf = ciphertext.clone();
    
    // الحل الصريح لتحديد نوع البيانات لـ AES
    let key_ref: &[u8] = key.as_slice();
    let iv_ref: &[u8] = iv.as_slice();
    
    let pt = match Aes256CbcDec::new_from_slices(key_ref, iv_ref) {
        Ok(has_decrypted) => match has_decrypted.decrypt_padded_mut::<Pkcs7>(&mut buf) {
            Ok(v) => v,
            Err(_) => return false,
        },
        Err(_) => return false,
    };

    let decrypted_hwid = match std::str::from_utf8(pt) {
        Ok(v) => v,
        Err(_) => return false,
    };

    // مراجعة الـ HWID المستخرج من الرخصة مع الخاص بالجهاز
    let current_hwid = get_device_id();
    decrypted_hwid == current_hwid
}

#[tauri::command]
fn get_hwid() -> String {
    get_device_id()
}

#[tauri::command]
fn verify_license(app_handle: tauri::AppHandle, key_content: String) -> Result<bool, String> {
    // 1. فحص صحة الترخيص ومطابقته للـ HWID 
    let is_valid = verify_license_logic(key_content.clone());

    if is_valid {
        // 2. مجلد الحفظ الآمن للتطبيق
        let mut path = app_handle.path_resolver()
            .app_local_data_dir()
            .ok_or("Could not find local data directory")?;
            
        // 3. إنشاء المجلد في حال عدم اكتمال التسطيب
        fs::create_dir_all(&path).map_err(|e| e.to_string())?;
        path.push("license.key");

        // 4. حفظ الكود لكي يُقرأ تلقائياً المرات القادمة
        fs::write(&path, key_content.trim()).map_err(|e| e.to_string())?;
        
        Ok(true)
    } else {
        Err("License verification failed. Incorrect or invalid key.".to_string())
    }
}

// دالة لتشغيل الهجرات (Migrations) تلقائياً عند بداية التطبيق
fn run_prisma_migrations(app: &tauri::AppHandle) -> Result<(), String> {
    // 1. تحديد مسار قاعدة البيانات في مجلد الـ AppLocalData الخاص بالنظام
    let app_dir = app.path_resolver()
        .app_local_data_dir()
        .ok_or("Could not resolve app local data directory")?;

    // التأكد من وجود المجلد
    if !app_dir.exists() {
        fs::create_dir_all(&app_dir).map_err(|e| e.to_string())?;
    }

    let db_path = app_dir.join("gym_database.db");
    let db_url = format!("file:{}", db_path.to_str().ok_or("Invalid path")?);

    // 2. حقن مسار قاعدة البيانات في متغير البيئة DATABASE_URL ليراه محرك Prisma
    std::env::set_var("DATABASE_URL", &db_url);
    println!("Database initialized at: {}", db_url);

    // 3. تشغيل أمر 'prisma migrate deploy' لتطبيق أي تغييرات جديدة في الهيكل
    // ملاحظة: في بيئة الإنتاج يفضل استخدام Sidecar لـ Prisma CLI أو Prisma Client Rust
    #[cfg(debug_assertions)]
    {
        println!("Running Prisma migrations via npx...");
        
        // محاولة تحديد مسار ملف السكيما بالبحث في المجلدات الأعلى
        let mut schema_path = std::env::current_dir().unwrap_or_default();
        let mut found = false;
        
        // البحث حتى 5 مستويات للأعلى (لتغطية src-tauri/target/debug)
        for _ in 0..5 {
            if schema_path.join("prisma").join("schema.prisma").exists() {
                found = true;
                break;
            }
            match schema_path.parent() {
                Some(p) => schema_path = p.to_path_buf(),
                None => break,
            }
        }

        let final_schema = schema_path.join("prisma").join("schema.prisma");
        println!("Using Prisma schema at: {:?}", final_schema);

        if !found {
            return Err("Could not find prisma/schema.prisma in any parent directory".to_string());
        }

        let schema_str = final_schema.to_str().ok_or("Invalid schema path")?;

        #[cfg(target_os = "windows")]
        let output = Command::new("cmd")
            .args(["/C", "npx", "prisma", "migrate", "deploy", "--schema", schema_str])
            .output()
            .map_err(|e| e.to_string())?;

        #[cfg(not(target_os = { "windows" }))]
        let output = Command::new("npx")
            .args(["prisma", "migrate", "deploy", "--schema", schema_str])
            .output()
            .map_err(|e| e.to_string())?;

        if !output.status.success() {
            let err = String::from_utf8_lossy(&output.stderr);
            println!("Migration Error: {}", err);
            return Err(format!("Migration failed: {}", err));
        }
        println!("Migrations applied successfully.");
    }
    
    Ok(())
}

#[tauri::command]
fn is_license_valid(app_handle: tauri::AppHandle) -> bool {
    check_license(&app_handle)
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let handle = app.handle();

            // تطبيق هجرات قاعدة البيانات وضبط المسار قبل القيام بأي عملية أخرى
            if let Err(e) = run_prisma_migrations(&handle) {
                eprintln!("Critical Error: Database initialization failed: {}", e);
            }

            let is_licensed = check_license(&handle);
            
            if !is_licensed {
                println!("Application is not licensed. Waiting for activation.");
                handle.emit_all("license-status", false).unwrap();
            } else {
                println!("License is Valid!");
                handle.emit_all("license-status", true).unwrap();
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![get_hwid, verify_license, is_license_valid])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
