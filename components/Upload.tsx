import React, {useState} from 'react'
import {useOutletContext} from "react-router";
import {CheckCircle, CheckCircle2, ImageIcon, UploadIcon} from "lucide-react";
import {
    ALLOWED_FILE_TYPES,
    MAX_FILE_SIZE_BYTES,
    PROGRESS_INTERVAL_MS,
    PROGRESS_STEP,
    REDIRECT_DELAY_MS
} from "../lib/constants";

interface UploadProps {
    onComplete: (base64: string) => void;
    onError?: (error: string) => void;
}

const Upload = ({onComplete, onError}: UploadProps) => {
    const [file, setFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false)
    const [progress, setProgress] = useState(0);
    const {isSignedIn} = useOutletContext<AuthContext>();

    const processFile = (files: FileList | null) => {
        if (!files || files.length === 0 || !isSignedIn) return;
        const selectedFile = files[0];

        // Validation
        if (!ALLOWED_FILE_TYPES.includes(selectedFile.type)) {
            onError?.("Invalid file type. Please upload a JPG or PNG.");
            return;
        }

        if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
            onError?.("File too large. Maximum size is 10MB.");
            return;
        }

        setFile(selectedFile);
        setProgress(0);

        const reader = new FileReader();
        let interval: NodeJS.Timeout | null = null;

        const clearAndReset = () => {
            if (interval) clearInterval(interval);
            setFile(null);
            setProgress(0);
        };

        reader.onload = (e) => {
            const base64 = e.target?.result as string;
            let currentProgress = 0;
            interval = setInterval(() => {
                currentProgress += PROGRESS_STEP;
                setProgress(currentProgress);
                if (currentProgress >= 100) {
                    if (interval) clearInterval(interval);
                    setTimeout(() => {
                        onComplete(base64);
                    }, REDIRECT_DELAY_MS);
                }
            }, PROGRESS_INTERVAL_MS);
        }

        reader.onerror = () => {
            clearAndReset();
            onError?.("Error reading file.");
        };

        reader.onabort = () => {
            clearAndReset();
            onError?.("File reading aborted.");
        };

        reader.readAsDataURL(selectedFile);
    }

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        if (isSignedIn) {
            setIsDragging(true);
        }
    }

    const handleDragLeave = () => {
        setIsDragging(false);
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (isSignedIn) {
            processFile(e.dataTransfer.files);
        }
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (isSignedIn) {
            processFile(e.target.files);
        }
    }

    return (
        <div className="upload">
            {!file ? (
                <div
                    className={`dropzone ${isDragging ? 'is-dragging' : ''}`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                >
                    <input
                        type="file"
                        className="drop-input"
                        accept=".jpg,.png"
                        disabled={!isSignedIn}
                        onChange={handleChange}
                    />
                    <div className="drop-content">
                        <div className="drop-icon">
                            <UploadIcon size={20}/>
                        </div>
                        <p>
                            {isSignedIn ? (
                                "Click to upload or just drag and drop"
                            ) : ("Sign in or Sign up with Puter to upload")}
                        </p>
                        <p className="help">
                            Maximum file size 10MB.
                        </p>
                    </div>
                </div>
            ) : (
                <div className="upload-status">
                    <div className="status-content">
                        <div className="status-icon">
                            {progress === 100 ? (
                                <CheckCircle2 className="check"/>
                            ) : (
                                <ImageIcon className="image"/>
                            )}
                        </div>
                        <h3>{file.name}</h3>
                        <div className='progress'>
                            <div className="bar" style={{width: `${progress}%`}}/>
                            <p className="status-text">
                                {progress < 100 ? 'Analyzing Floor plan ...' : 'Redirecting...'}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
export default Upload;
