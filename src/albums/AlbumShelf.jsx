import React from 'react';
import { AlbumPageLink } from '../motion/AlbumPage.jsx';

export function AlbumShelf({ albums, recent, filtered }) {
  return (
    <>
      {!filtered && recent.length > 0 && (
        <section className="recent-shelf" aria-label="最近打开的相簿">
          <h2>最近打开</h2>
          <div>
            {recent.map((album, index) => (
              <AlbumPageLink
                index={index}
                key={album.id}
                album={album}
                compact
              />
            ))}
          </div>
        </section>
      )}
      <div className="album-shelf">
        {albums.map((album, index) => (
          <AlbumPageLink index={index} key={album.id} album={album} />
        ))}
      </div>
    </>
  );
}
