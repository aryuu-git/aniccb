import React from 'react';
import { AlbumPageLink } from '../motion/AlbumPage.jsx';

export function AlbumShelf({ albums, lastOpened }) {
  return (
    <div className="album-shelf">
      {albums.map((album, index) => (
        <AlbumPageLink index={index} key={album.id} album={album} recent={album.id === lastOpened} />
      ))}
    </div>
  );
}
