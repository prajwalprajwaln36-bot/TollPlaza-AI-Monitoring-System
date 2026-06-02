import fs from 'fs';

const content = fs.readFileSync('c:\\Users\\Prajwal N\\Downloads\\TollPlaza-AI-Monitoring-System-main\\TollPlaza-AI-Monitoring-System-main\\client\\src\\pages\\ANPRPage.jsx', 'utf8');

const tags = [];
const regex = /<(\/?[a-zA-Z0-9.:-]+)/g;
let match;

while ((match = regex.exec(content)) !== null) {
    const tag = match[1];
    const line = content.substring(0, match.index).split('\n').length;
    
    if (tag.startsWith('/')) {
        const tagName = tag.substring(1);
        const last = tags.pop();
        if (last.name !== tagName) {
            console.log(`Mismatch at line ${line}: Expected </${last.name}> (from line ${last.line}), found <${tag}>`);
        }
    } else {
        const startIdx = match.index;
        const endIdx = content.indexOf('>', startIdx);
        const tagContent = content.substring(startIdx, endIdx);
        // Better self-closing check
        const isSelfClosing = tagContent.trim().endsWith('/') || ['img', 'input', 'br', 'hr', 'link', 'meta'].includes(tag.toLowerCase());
        if (!isSelfClosing) {
            tags.push({ name: tag, line: line });
        }
    }
}

if (tags.length > 0) {
    console.log(`Unclosed tags: ${tags.map(t => `${t.name} (line ${t.line})`).join(', ')}`);
} else {
    console.log('All tags balanced!');
}
