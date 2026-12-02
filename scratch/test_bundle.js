const http = require('http');

const req = http.get('http://127.0.0.1:8081/index.bundle?platform=android&dev=true&hot=false', (res) => {
    console.log('HTTP Status:', res.statusCode);
    let data = '';
    res.on('data', (chunk) => {
        data += chunk;
        if (data.length > 5000 && res.statusCode !== 200) {
            req.destroy();
        }
    });
    res.on('end', () => {
        if (res.statusCode === 200) {
            console.log('Bundle loaded successfully! Size:', data.length);
        } else {
            console.log('Bundle failed! Error response:', data.slice(0, 1000));
        }
    });
});

req.on('error', (e) => {
    console.error('Request error:', e.message);
});
req.setTimeout(60000, () => {
    console.error('Request timed out after 60s');
    req.destroy();
});
