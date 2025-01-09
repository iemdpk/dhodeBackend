const express = require('express');
const app = express();
const port = 3005;
const multer = require('multer');
const AWS = require('aws-sdk');
const cors = require('cors');

// Use CORS middleware
app.use(cors());

// Import and use routes (if these files are properly configured)
app.use('/auth', require('./routes/auth'));
app.use('/admin', require('./routes/admin'));
app.use('/sharepoint', require('./routes/sharepoint'));

// Root route
app.get('/', (req, res) => {
    res.send("Server is Running");
});

// Set up AWS credentials
AWS.config.update({
    region: 'ap-south-1',
    accessKeyId: 'AKIA2UC3AAHMKAERVFGB', // Replace with environment variables
    secretAccessKey: '0gllpUxQs2n+PJGNSEqGAposgWXTovDRJnparWNg', // Replace with environment variables
});

// Create an S3 client
const s3 = new AWS.S3();

// Set up Multer
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

// File upload endpoint
app.post('/upload', upload.single('file'), (req, res) => {
    console.log("This is The FIleasd ");
    if (!req.file) {
        return res.status(400).send('No file provided');
    }

    const file = req.file;

    // Logging file details
    console.log("Received file:", file);

    // Upload parameters for S3
    const uploadParams = {
        Bucket: 'dhode', // Replace with your bucket name
        Key: file.originalname, // File name in S3
        Body: file.buffer,
        ContentType: file.mimetype, // Ensure correct MIME type
    };

    // Upload to S3
    s3.upload(uploadParams, (err, data) => {
        if (err) {
            console.error("Error uploading to S3:", err);
            return res.status(500).send('Failed to upload file');
        }
        console.log("File uploaded successfully:", data);
        res.send({ message: 'File uploaded successfully!', data });
    });
});

// Start the server
app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
