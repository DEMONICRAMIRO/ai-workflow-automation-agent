/**
 * ChatInput — text input + file upload + submit button.
 *
 * Botanical Observatory theme: pill-shaped input bar with ghost border,
 * paperclip file upload button, and primary-green send CTA.
 *
 * File upload flow:
 *  1. User clicks the paperclip → hidden <input type="file" accept=".csv"> opens.
 *  2. On file selection, POSTs the file to /upload via FormData.
 *  3. Stores the returned file_url and displays the filename chip.
 *  4. On submit, passes both the command text AND the file_url to onSubmit.
 */

import { useState, useCallback, useRef } from "react";
import { Paperclip, Send, Loader2, X, FileText } from "lucide-react";
import { API_BASE_URL } from "../config";
import type { UploadResponse } from "../types";

interface ChatInputProps {
  onSubmit: (command: string, fileUrl?: string) => void;
  isLoading: boolean;
}

export function ChatInput({ onSubmit, isLoading }: ChatInputProps) {
  const [command, setCommand] = useState("");
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setIsUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch(`${API_BASE_URL}/upload`, {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const detail = await res.json().catch(() => ({}));
          throw new Error(
            detail.detail ?? `Upload failed: ${res.status}`
          );
        }

        const data: UploadResponse = await res.json();
        setFileUrl(data.file_url);
        setFileName(data.filename);
      } catch (err) {
        console.error("File upload error:", err);
        setFileUrl(null);
        setFileName(null);
      } finally {
        setIsUploading(false);
        // Reset the input so the same file can be re-selected
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    },
    []
  );

  const clearFile = useCallback(() => {
    setFileUrl(null);
    setFileName(null);
  }, []);

  const handleSubmit = useCallback(() => {
    const trimmed = command.trim();
    if (!trimmed || isLoading) return;
    onSubmit(trimmed, fileUrl ?? undefined);
    setCommand("");
    setFileUrl(null);
    setFileName(null);
  }, [command, isLoading, onSubmit, fileUrl]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit]
  );

  return (
    <div className="p-6 pt-0">
      <div className="max-w-4xl mx-auto glass-surface rounded-full p-2 border border-outline-variant/20 shadow-2xl focus-within:border-primary/40 transition-all">
        <div className="flex items-center gap-3">
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileSelect}
            id="csv-file-upload"
          />

          {/* Paperclip upload button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading || isLoading}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-deep-jungle text-mint-text hover:bg-deep-jungle/80 transition-colors disabled:opacity-40 shrink-0"
            title="Attach CSV file"
            id="file-upload-btn"
          >
            {isUploading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Paperclip className="w-5 h-5" />
            )}
          </button>

          {/* File chip (shown when a file is attached) */}
          {fileName && (
            <div className="flex items-center gap-1.5 bg-deep-jungle border border-mint-text/10 px-3 py-1.5 rounded-full text-mint-text mr-1 shrink-0 animate-in">
              <FileText className="w-3.5 h-3.5" />
              <span className="text-[11px] font-medium font-label max-w-[120px] truncate">
                {fileName}
              </span>
              <button
                type="button"
                onClick={clearFile}
                className="hover:text-white transition-colors flex items-center ml-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Text input */}
          <input
            id="chat-input"
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Instruct the Observatory..."
            disabled={isLoading}
            className="flex-1 bg-transparent border-none text-mint-text placeholder-accent-green/30 focus:ring-0 focus:outline-none font-body text-sm disabled:opacity-50"
            autoComplete="off"
          />

          {/* Submit button */}
          <button
            id="chat-submit"
            type="button"
            onClick={handleSubmit}
            disabled={isLoading || !command.trim()}
            className="bg-primary text-on-primary w-10 h-10 rounded-full flex items-center justify-center hover:shadow-[0_0_15px_rgba(169,210,182,0.3)] hover:scale-105 active:scale-95 transition-all disabled:opacity-40 disabled:hover:shadow-none disabled:hover:scale-100 shrink-0"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
