const express = require('express');
const app = express();
const port = 3005;
const multer = require('multer');
const AWS = require('aws-sdk');
const cors = require('cors');
const IBM = require('ibm-cos-sdk');

// Use CORS middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Import and use routes (if these files are properly configured)
app.use('/auth', require('./routes/auth'));
app.use('/admin', require('./routes/admin'));
app.use('/sharepoint', require('./routes/sharepoint'));
app.use('/rider', require('./routes/rider'));

// Root route
app.get('/', (req, res) => {
    res.send("Server is Running");
});
console.log("Hello world")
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



var config = {
    endpoint: 's3.us-south.cloud-object-storage.appdomain.cloud',
    apiKeyId: '2sPeOHqqlNM1_j7qSzCtPI7ZxjvD0-WRC33ncdxmn687',
    serviceInstanceId: 'crn:v1:bluemix:public:cloud-object-storage:global:a/90d61f8451de4d639fd955d9ca360e6f:ba65479d-a765-4b07-be58-814cece3ebcd:bucket:dhode',
    signatureVersion: 'iam',
};

var cos = new IBM.S3(config);


const storage = multer.memoryStorage();
const upload1 = multer({ storage: storage });


async function multiPartUpload(bucketName, itemName, fileBuffer) {
    try {
        const { UploadId } = await cos.createMultipartUpload({
            Bucket: bucketName,
            Key: itemName
        }).promise();

        const partSize = 5 * 1024 * 1024; // 5 MB
        const parts = Math.ceil(fileBuffer.length / partSize);
        const uploadPromises = [];

        for (let i = 0; i < parts; i++) {
            const start = i * partSize;
            const end = Math.min(start + partSize, fileBuffer.length);
            const partBuffer = fileBuffer.slice(start, end);

            const uploadPartPromise = cos.uploadPart({
                Bucket: bucketName,
                Key: itemName,
                PartNumber: i + 1,
                UploadId: UploadId,
                Body: partBuffer
            }).promise();

            uploadPromises.push(uploadPartPromise);
        }

        const uploadedParts = await Promise.all(uploadPromises);
        const completeParts = uploadedParts.map((part, index) => ({
            ETag: part.ETag,
            PartNumber: index + 1
        }));

        await cos.completeMultipartUpload({
            Bucket: bucketName,
            Key: itemName,
            UploadId: UploadId,
            MultipartUpload: {
                Parts: completeParts
            }
        }).promise();

        console.log('Upload completed successfully');
    } catch (error) {
        console.error(`ERROR: ${error.code} - ${error.message}`);
        // Optionally, abort the multipart upload if there's an error
        await cos.abortMultipartUpload({
            Bucket: bucketName,
            Key: itemName,
            UploadId: "1234"
        }).promise();
    }
}

app.post('/add_img_ibm', upload1.single('file'), async (req, res) => {
    let UploadId = 1234
    try {
        const file = req.file;
        const fileName = file.originalname;
        const fileBuffer = file.buffer;
        let UploadId = 1234;
        await multiPartUpload("dhode", fileName, fileBuffer);
        res.send({ fileName, fileSize: file.size });
    } catch (error) {
        console.log("This is Error ",error);
        res.status(500).send({ error: error });
    }
});


// Start the server
app.listen(port,'0.0.0.0',() => {
    console.log(`Server is running on port ${port}`);
});
