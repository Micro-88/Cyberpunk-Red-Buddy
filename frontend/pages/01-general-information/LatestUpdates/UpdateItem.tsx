import React from 'react';

interface UpdateItemProps {
  date: string;
  title: string;
  summary?: string;
  onClick: () => void;
  onHover?: () => void;
}

export const UpdateItem: React.FC<UpdateItemProps> = ({
  date,
  title,
  summary,
  onClick,
  onHover
}) => {
  return (
    <button
      className="latest-update-item"
      type="button"
      onClick={onClick}
      onMouseEnter={onHover}
      aria-label={`Read update: ${title}`}
    >
      <time className="latest-update-item__date" dateTime={date}>
        {date}
      </time>
      <span className="latest-update-item__heading">
        <span className="latest-update-item__title">{title}</span>
        <span className="latest-update-item__arrow" aria-hidden="true">
          &gt;
        </span>
      </span>

      {summary && (
        <span className="latest-update-item__summary">
          {summary}
        </span>
      )}
    </button>
  );
};
