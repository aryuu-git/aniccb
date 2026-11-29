import React from 'react';
import { Character } from '../characters/characters.jsx';
import { UploadFileList } from './UploadFileList.jsx';

function uploadState({ items, busy, saved }) {
  const processing = items.some((item) => item.state === 'processing');
  const failures = items.filter((item) =>
    ['failed', 'invalid'].includes(item.state),
  ).length;
  if (busy && processing) return { message: '正在保存高清图', id: 'pages' };
  if (busy) return { message: '正在上传', id: 'focus' };
  if (saved === items.length)
    return { message: '已加入 ' + saved + ' 张', id: 'cheer' };
  if (failures)
    return {
      message: '已加入 ' + saved + ' 张 · ' + failures + ' 张未上传',
      id: 'oops',
    };
  return { message: '已加入 ' + saved + ' 张', id: 'cheer' };
}

export function UploadPanel({ queue }) {
  const { items, busy, saved, percent, cancel, retry, clear } = queue;
  if (!items.length) return null;
  const retryable = items.some((item) =>
    ['failed', 'canceled'].includes(item.state),
  );
  const { message, id } = uploadState(queue);
  return (
    <section className="upload-panel glass" aria-label="上传队列">
      <div className="upload-summary">
        <Character id={id} sizes="46px" />
        <div className="upload-status">
          <strong role="status">{message}</strong>
          <span>
            {saved} / {items.length} 张{busy && ' · ' + percent + '%'}
          </span>
        </div>
        {busy ? (
          <button className="quiet" onClick={cancel}>
            取消剩余
          </button>
        ) : (
          <div className="upload-actions">
            {retryable && (
              <button className="quiet" onClick={retry}>
                重试
              </button>
            )}
            <button className="quiet" onClick={clear}>
              收起
            </button>
          </div>
        )}
      </div>
      {(busy || saved === items.length) && (
        <progress value={percent} max="100" aria-label="整批上传进度" />
      )}
      <UploadFileList items={items} />
    </section>
  );
}
