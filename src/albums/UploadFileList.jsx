import React, { useState } from 'react';

export const fileStates = {
  queued: '排队中',
  uploading: '上传中',
  processing: '保存中',
  saved: '已加入',
  failed: '上传失败',
  invalid: '无法上传',
  canceled: '已取消',
};

function prettyBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 ** 2) return Math.round(bytes / 1024) + ' KB';
  return (bytes / 1024 ** 2).toFixed(1) + ' MB';
}

function FileProgress({ item }) {
  const size = Math.max(1, item.file.size);
  const loaded = Math.min(item.loaded, size);
  const active = item.state === 'uploading';
  return (
    <li data-state={item.state} className="upload-file-row">
      <div className="upload-file-name">
        <span title={item.file.name}>{item.file.name}</span>
        <span>{prettyBytes(item.file.size)}</span>
      </div>
      <div className="upload-file-state">
        <span>{item.error || fileStates[item.state]}</span>
        {active && (
          <progress
            value={loaded}
            max={size}
            aria-label={item.file.name + ' 的进度'}
          />
        )}
      </div>
    </li>
  );
}

export function UploadFileList({ items }) {
  const [showAll, changeView] = useState(false);
  const problems = items.filter((item) =>
    ['failed', 'invalid', 'canceled'].includes(item.state),
  );
  const active = items.filter((item) =>
    ['uploading', 'processing'].includes(item.state),
  );
  const displayed =
    showAll || items.length <= 4 ? items : [...active, ...problems].slice(0, 6);
  return (
    <>
      {displayed.length > 0 && (
        <ul className="upload-files" aria-label="文件上传进度">
          {displayed.map((item) => (
            <FileProgress key={item.id} item={item} />
          ))}
        </ul>
      )}
      {items.length > 4 && (
        <button
          className="quiet"
          type="button"
          aria-expanded={showAll}
          onClick={() => changeView(!showAll)}
        >
          {showAll ? '收起文件' : '查看全部 ' + items.length + ' 个文件'}
        </button>
      )}
    </>
  );
}
