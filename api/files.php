<?php

const MAX_RECEIPT_SIZE = 2 * 1024 * 1024;

class ReceiptValidationException extends RuntimeException
{
}

// Get private receipt storage directory.
function receiptDirectory(): string
{
    $configured = getenv('RECEIPT_STORAGE_DIR');
    $directory = $configured ?: dirname(__DIR__, 2) . '/wallet-buddy-uploads';

    if (!is_dir($directory)) {
        if (!mkdir($directory, 0700, true) && !is_dir($directory)) {
            throw new RuntimeException('Could not create receipt directory.');
        }
    }

    return $directory;
}

// Obtain a safe path for a stored receipt.
function receiptFilePath(string $filename): string
{
    if (!preg_match('/\A[a-f0-9]{32}\.(jpg|png)\z/', $filename)) {
        throw new RuntimeException('Invalid receipt filename.');
    }

    return receiptDirectory() . DIRECTORY_SEPARATOR . $filename;
}

// Validate and store an uploaded receipt.
function saveReceipt(array $file): string
{
    if (($file['error'] ?? null) === UPLOAD_ERR_INI_SIZE ||
        ($file['error'] ?? null) === UPLOAD_ERR_FORM_SIZE) {
        throw new ReceiptValidationException('Receipt size must not exceed 2 MB.', 413);
    }

    if (($file['error'] ?? null) !== UPLOAD_ERR_OK) {
        throw new ReceiptValidationException('Receipt upload failed.', 422);
    }

    $temporaryPath = $file['tmp_name'] ?? '';

    if (!is_string($temporaryPath) || !is_uploaded_file($temporaryPath)) {
        throw new ReceiptValidationException('Invalid uploaded file.', 422);
    }

    $size = filesize($temporaryPath);

    if ($size === false || $size === 0) {
        throw new ReceiptValidationException('Receipt file is empty or invalid.', 422);
    }

    if ($size > MAX_RECEIPT_SIZE) {
        throw new ReceiptValidationException('Receipt size must not exceed 2 MB.', 413);
    }

    $allowedTypes = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png'
    ];

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($temporaryPath);

    $image = @getimagesize($temporaryPath);

    if (
        !isset($allowedTypes[$mime]) ||
        $image === false ||
        ($image['mime'] ?? '') !== $mime
    ) {
        throw new ReceiptValidationException('Only valid JPG and PNG images are allowed.', 415);
    }

    $extension = $allowedTypes[$mime];

    $filename = bin2hex(random_bytes(16))
        . '.' . $extension;

    $destination = receiptFilePath($filename);

    if (!move_uploaded_file($temporaryPath, $destination)) {
        throw new RuntimeException('Could not save receipt file.');
    }

    return $filename;
}

// Remove a stored receipt from disk.
function removeReceipt(string $filename): void
{
    $path = receiptFilePath($filename);

    if (is_file($path) && !@unlink($path)) {
        error_log('Could not remove receipt file.');
    }
}
