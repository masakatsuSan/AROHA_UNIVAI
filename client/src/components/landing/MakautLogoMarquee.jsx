import { useState } from 'react';
import PropTypes from 'prop-types';
import { MAKAUT_MARQUEE_ROWS } from '../../data/makautInstitutions.js';

function getInitials(shortName, institutionName) {
  if (shortName && shortName.length <= 6) return shortName;
  return institutionName
    .split(/\s+/)
    .filter((word) => word && !['of', 'and', '&', 'the'].includes(word.toLowerCase()))
    .slice(0, 3)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

function InstitutionItem({ item, isHovered, isRowDimmed, isHiddenFromA11y, onEnter, onLeave }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showLogo = Boolean(item.officialLogo) && !imgFailed;
  const initials = getInitials(item.shortName, item.institutionName);

  return (
    <div
      className="flex shrink-0 items-center"
      aria-hidden={isHiddenFromA11y ? 'true' : undefined}
    >
      <a
        href={item.officialWebsite}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={isHiddenFromA11y ? -1 : 0}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        onFocus={onEnter}
        onBlur={onLeave}
        title={item.institutionName}
        className="aroha-marquee-item relative flex shrink-0 items-center gap-3 px-5 py-1.5 focus:outline-none sm:gap-3.5 sm:px-7"
        style={{
          transform: isHovered ? 'scale(1.05)' : 'scale(1)',
          zIndex: isHovered ? 20 : 1,
        }}
      >
        {showLogo ? (
          <img
            src={item.officialLogo}
            alt={isHiddenFromA11y ? '' : `${item.institutionName} logo`}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="pointer-events-none h-9 w-auto max-w-[92px] shrink-0 object-contain transition-[filter,opacity] duration-300 ease-out sm:h-10 sm:max-w-[106px] md:h-11 md:max-w-[118px]"
            style={{
              filter: isHovered
                ? 'grayscale(0)'
                : 'grayscale(1) contrast(1.08)',
              opacity: isHovered ? 1 : isRowDimmed ? 0.34 : 0.78,
              mixBlendMode: 'multiply',
            }}
          />
        ) : (
          <span
            aria-hidden="true"
            className="pointer-events-none flex h-8 min-w-[2.25rem] shrink-0 items-center justify-center px-1 font-sans text-xs font-semibold tracking-[0.06em] transition-[color,opacity] duration-300 ease-out sm:h-9 sm:min-w-[2.5rem] sm:text-[13px]"
            style={{
              color: isHovered ? item.brandColor : '#475569',
              opacity: isHovered ? 1 : isRowDimmed ? 0.36 : 0.72,
            }}
          >
            {initials}
          </span>
        )}

        <span
          className="pointer-events-none whitespace-nowrap font-sans text-[13px] font-medium tracking-[-0.01em] transition-[color,opacity] duration-300 ease-out sm:text-[14px] md:text-[15px]"
          style={{
            color: isHovered ? item.brandColor : '#334155',
            opacity: isHovered ? 1 : isRowDimmed ? 0.45 : 0.92,
          }}
        >
          {item.institutionName}
        </span>
      </a>

      <span
        aria-hidden="true"
        className="pointer-events-none h-5 w-px shrink-0 bg-[#0A1628]/[0.1] sm:h-6"
      />
    </div>
  );
}

InstitutionItem.propTypes = {
  item: PropTypes.shape({
    institutionName: PropTypes.string.isRequired,
    shortName: PropTypes.string.isRequired,
    officialWebsite: PropTypes.string.isRequired,
    officialLogo: PropTypes.string,
    brandColor: PropTypes.string.isRequired,
  }).isRequired,
  isHovered: PropTypes.bool.isRequired,
  isRowDimmed: PropTypes.bool.isRequired,
  isHiddenFromA11y: PropTypes.bool.isRequired,
  onEnter: PropTypes.func.isRequired,
  onLeave: PropTypes.func.isRequired,
};

export function MakautLogoMarquee({ isActive = true, isVisited = true }) {
  const [hovered, setHovered] = useState(null); // { rowId, key } | null

  const clearHover = (key) => {
    setHovered((prev) => {
      if (!key) return null;
      return prev && prev.key === key ? null : prev;
    });
  };

  const handleEnter = (rowId, key) => (e) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
      return;
    }
    setHovered({ rowId, key });
  };

  return (
    <section
      aria-label="MAKAUT-affiliated engineering institutions"
      onPointerLeave={() => clearHover(null)}
      className="aroha-marquee-section relative w-full overflow-x-clip border-y border-[#E2ECFF]/60 bg-[#F6F9FF] py-16 sm:py-20 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center lg:py-24"
    >
      <div
        className={`aroha-reveal mx-auto mb-10 max-w-3xl px-4 text-center sm:mb-14 sm:px-6 ${
          isVisited ? 'is-active' : ''
        }`}
      >
        <p className="mb-3 font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
          ACROSS WEST BENGAL
        </p>
        <p className="font-sans text-[17px] font-medium leading-relaxed tracking-[-0.015em] text-[#475569] sm:text-[21px] md:text-[24px]">
          <span className="font-semibold text-[#0A1628]">10,000+</span> active{' '}
          <span className="font-semibold text-[#0A1628]">MAKAUT</span> students trust{' '}
          <span className="font-semibold text-[#0A1628]">AROHA</span> as their semester
          partner — and they are from
        </p>
      </div>

      <div className="relative w-full">
        {/* Edge fade masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#F6F9FF] via-[#F6F9FF]/80 to-transparent sm:w-24 md:w-36"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#F6F9FF] via-[#F6F9FF]/80 to-transparent sm:w-24 md:w-36"
        />

        <div className="aroha-marquee-rows flex flex-col gap-6 sm:gap-8 md:gap-9">
        {MAKAUT_MARQUEE_ROWS.map((row) => {
          const isRowPaused = hovered?.rowId === row.id;

          return (
            <div
              key={row.id}
              onPointerLeave={() => {
                setHovered((prev) => (prev && prev.rowId === row.id ? null : prev));
              }}
              className={`aroha-marquee-viewport relative w-full overflow-hidden py-2 ${
                isRowPaused ? 'is-row-paused' : ''
              }`}
            >
              <div
                className={`aroha-marquee-track flex w-max items-center ${
                  row.direction === 'right'
                    ? 'aroha-marquee-right'
                    : 'aroha-marquee-left'
                }`}
                style={{
                  animationDuration: `${row.durationSec}s`,
                  animationPlayState: isActive && !isRowPaused ? 'running' : 'paused',
                }}
              >
                {/* Primary track pass */}
                {row.entries.map(({ item, isRepeat, slotKey }) => {
                  const key = `${slotKey}-a`;
                  const isItemHovered = hovered?.key === key;
                  return (
                    <InstitutionItem
                      key={key}
                      item={item}
                      isHovered={isItemHovered}
                      isRowDimmed={isRowPaused && !isItemHovered}
                      isHiddenFromA11y={isRepeat}
                      onEnter={handleEnter(row.id, key)}
                      onLeave={() => clearHover(key)}
                    />
                  );
                })}

                {/* Duplicate track pass for seamless infinite loop */}
                {row.entries.map(({ item, slotKey }) => {
                  const key = `${slotKey}-b`;
                  const isItemHovered = hovered?.key === key;
                  return (
                    <InstitutionItem
                      key={key}
                      item={item}
                      isHovered={isItemHovered}
                      isRowDimmed={isRowPaused && !isItemHovered}
                      isHiddenFromA11y={true}
                      onEnter={handleEnter(row.id, key)}
                      onLeave={() => clearHover(key)}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </section>
  );
}

MakautLogoMarquee.propTypes = {
  isActive: PropTypes.bool,
  isVisited: PropTypes.bool,
};

export default MakautLogoMarquee;
