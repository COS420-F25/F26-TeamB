import React, { ChangeEvent, DragEvent, useRef, useState } from 'react';
import type { ImportedFiles } from '../../WeFlectComponents/react/hooks/useImportedFiles';
import { gatherDropEntries, namedFile } from '../../WeFlectComponents/react/lib/dropFiles';

export interface FileUploadBoxProps {
  /**
   * The files added so far and how to add more, from useImportedFiles. Owned by
   * the caller so the list survives leaving the upload screen and coming back.
   */
  files: ImportedFiles;
}

/**
 * The three intake routes (file picker, folder picker, drag-and-drop) and the
 * list of what was added. Files are read and parsed in the browser by
 * useImportedFiles; nothing is stored or uploaded.
 */
function FileUploadBox({ files }: FileUploadBoxProps): React.JSX.Element {
  const [isOver, setIsOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handlePick = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    void files.addFiles(Array.from(input.files ?? []).map(namedFile));
    // Reset so picking the same files or folder again still fires a change event.
    input.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setIsOver(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setIsOver(false);
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setIsOver(false);
    // gatherDropEntries captures the dropped entries synchronously and recurses into folders.
    void gatherDropEntries(event.dataTransfer).then(files.addFiles);
  };

  return (
    <section
      className={`upload-dropzone${isOver ? ' upload-dropzone-active' : ''}`}
      aria-label="File upload area"
      onDragOver={handleDragOver}
      onDragEnter={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="upload-icon" aria-hidden="true">
        ↑
      </div>

      <h2>Add your AI logs</h2>
      <p>Drag files or a folder here, or choose below</p>

      <div className="upload-file-buttons">
        <button
          type="button"
          className="upload-outline-button"
          onClick={() => fileInputRef.current?.click()}
        >
          Choose files
        </button>
        <button
          type="button"
          className="upload-outline-button"
          onClick={() => folderInputRef.current?.click()}
        >
          Choose a folder
        </button>
      </div>

      <span className="upload-supported-formats">Supports .json, .jsonl, .txt and .md</span>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".json,.jsonl,.txt,.md"
        style={{ display: 'none' }}
        aria-label="Choose files"
        onChange={handlePick}
      />

      {/* webkitdirectory/directory aren't in React's typings, so they're spread in untyped */}
      <input
        ref={folderInputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        aria-label="Choose a folder"
        {...{ webkitdirectory: '', directory: '' }}
        onChange={handlePick}
      />

      {files.rows.length > 0 && (
        <div className="upload-file-list-wrapper">
          <ul className="upload-file-list mb-0" aria-live="polite">
            {files.rows.map((row) => (
              <li key={row.path}>
                <span>{row.path}</span>
                <span className={`upload-file-format${row.count === 0 ? ' upload-file-format-empty' : ''}`}>
                  {row.format === 'unknown' && row.count === 0
                    ? 'skipped · not a conversation file'
                    : `${row.format} · ${row.count} conv`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {files.hasFiles && (
        <button type="button" className="upload-outline-button upload-clear-button" onClick={files.clear}>
          Clear all
        </button>
      )}

      {files.summary && (
        <p className="upload-import-summary" role="status">
          {files.summary}
        </p>
      )}
    </section>
  );
}

export default FileUploadBox;
