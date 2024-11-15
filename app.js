const AWS = require('aws-sdk');
const sharp = require('sharp');
const env = process.env.env;
const s3 = new AWS.S3();

const sizes = [120, 240, 680, 1200]; // predetermined sizes

exports.handler = async (event) => {
    const srcBucket = event.Records[0].s3.bucket.name;
    const srcKey = decodeURIComponent(event.Records[0].s3.object.key.replace(/\+/g, ' '));
    const dstBucket = env === 'dev' ? 'vently-images-dev' : 'vently-images-prod'; // replace with your destination bucket name

    try {
        const params = {
            Bucket: srcBucket,
            Key: srcKey
        };

        const origImage = await s3.getObject(params).promise();

        await Promise.all(sizes.map(async (size) => {
            const resizedImage = await sharp(origImage.Body).rotate()
                .resize({ width: size, fit: 'cover' })
                .toBuffer();

            const dstKey = `${size}/${srcKey}`;

            const uploadParams = {
                Bucket: dstBucket,
                Key: dstKey,
                Body: resizedImage,
                ContentType: 'image/jpeg'
            };

            await s3.putObject(uploadParams).promise();
        }));

        return {
            statusCode: 200,
            body: JSON.stringify({
                message: 'Images resized and uploaded successfully'
            })
        };
    } catch (error) {
        console.error(error);
        return {
            statusCode: 500,
            body: JSON.stringify({
                message: 'Error resizing and uploading images',
                error: error.message
            })
        };
    }
};
