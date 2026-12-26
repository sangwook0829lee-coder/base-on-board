import React, { useState } from 'react';
import { getKboTeamInfo } from '../engine/kboTeams';

interface TeamBadgeProps {
  teamName: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  xs: 'h-4 w-4 text-[8px]',
  sm: 'h-5 w-5 text-[9px]',
  md: 'h-7 w-7 text-[10px]',
  lg: 'h-10 w-10 text-xs',
};

export const TeamBadge: React.FC<TeamBadgeProps> = ({ teamName, size = 'sm' }) => {
  const info = getKboTeamInfo(teamName);
  const [imgError, setImgError] = useState(false);

  if (info.logoPath && !imgError) {
    return (
      <img
        src={info.logoPath}
        alt={info.name}
        onError={() => setImgError(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover shrink-0 shadow-2xs border border-black/10`}
      />
    );
  }

  return (
    <span
      className={`${SIZE_CLASSES[size]} inline-flex items-center justify-center rounded-full font-black tracking-tighter shrink-0 shadow-2xs`}
      style={{
        backgroundColor: info.primaryColor,
        color: info.textColor,
        border: `1.5px solid ${info.secondaryColor}`,
      }}
    >
      {info.abbr}
    </span>
  );
};
