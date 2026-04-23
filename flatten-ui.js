const fs = require('fs');
const path = require('path');

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const p = path.join(dir, file);
    if (fs.statSync(p).isDirectory()) {
      processDir(p);
    } else if (p.endsWith('.tsx') || p.endsWith('.ts')) {
      let content = fs.readFileSync(p, 'utf8');
      let newContent = content;

      newContent = newContent.replace(/import\s+\{[^}]*\}\s+from\s+['"]motion\/react['"];?/g, '');
      newContent = newContent.replace(/<AnimatePresence[^>]*>(\s*\{[^}]+\}\s*)<\/AnimatePresence>/g, '$1'); 
      newContent = newContent.replace(/<AnimatePresence[^>]*>/g, '<>');
      newContent = newContent.replace(/<\/AnimatePresence>/g, '</>');

      newContent = newContent.replace(/<motion\.([a-zA-Z0-9]+)/g, '<$1');
      newContent = newContent.replace(/<\/motion\.([a-zA-Z0-9]+)>/g, '</$1>');

      function removeProp(propName, text) {
        const braceRegex = new RegExp(`\\s+${propName}=(?:{[^{}]*(?:{[^{}]*}[^{}]*)*})`, 'g');
        let last;
        do { last = text; text = text.replace(braceRegex, ''); } while (text !== last);
        const quoteRegex = new RegExp(`\\s+${propName}="[^"]*"`, 'g');
        text = text.replace(quoteRegex, '');
        const blockRegex = new RegExp(`\\s+${propName}={{[^}]*}}`, 'g');
        text = text.replace(blockRegex, '');
        return text;
      }

      newContent = removeProp('initial', newContent);
      newContent = removeProp('animate', newContent);
      newContent = removeProp('exit', newContent);
      newContent = removeProp('transition', newContent);
      newContent = removeProp('whileHover', newContent);
      newContent = removeProp('whileTap', newContent);

      newContent = newContent.replace(/\s+layout\b/g, '');
      newContent = newContent.replace(/\s+layoutId="[^"]*"/g, '');

      newContent = newContent.replace(/blur-[a-zA-Z0-9]+/g, 'hidden'); 
      newContent = newContent.replace(/backdrop-blur-[a-zA-Z0-9]+/g, ''); 
      newContent = newContent.replace(/shadow-\[.*?\]/g, 'shadow-none'); 
      
      if (content !== newContent) {
        fs.writeFileSync(p, newContent);
        console.log("Processed:", p);
      }
    }
  }
}

console.log('Flattening UI...');
processDir(path.join(__dirname, 'src'));
console.log('Done flattening UI.');
