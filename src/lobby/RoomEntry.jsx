import React, { forwardRef } from 'react';
import { ArrowRight, Layers } from 'lucide-react';
import { Character } from '../characters/characters.jsx';
import { RoomCodeField } from './RoomCodeField.jsx';

export const RoomEntry = forwardRef(function RoomEntry(
  { admission, onOpenAlbums },
  inputRef,
) {
  const { code, edit, enter, pending, error } = admission;
  return (
    <section id="lobby-entry" className="lobby-entry">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          enter(code);
        }}
      >
        <label htmlFor="lobby-room-code">加入房间</label>
        <RoomCodeField
          inputRef={inputRef}
          code={code}
          edit={edit}
          error={error}
        />
        <button
          type="submit"
          className="lobby-primary"
          data-code-ready={code.length === 6 && !pending}
          disabled={code.length !== 6 || pending}
        >
          {pending ? '正在进入…' : '进入房间'} <ArrowRight size={19} />
        </button>
        {error && (
          <div
            id="lobby-admission-error"
            className="admission-error"
            role="alert"
          >
            <Character id="curious" sizes="32px" />
            <span>{error}</span>
          </div>
        )}
      </form>
      <button
        type="button"
        id="lobby-open-albums"
        className="lobby-open-albums"
        onClick={onOpenAlbums}
      >
        <Layers size={20} /> <span>选相簿开房</span>
        <ArrowRight size={17} />
      </button>
    </section>
  );
});
