'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { useApp } from '../context/appcontext';
import { fetchtmdb, normlist, GENRE_LIST, TmdbListResponse } from '../lib/tmdb';
import { MediaItem, VideoSource } from '../lib/types';
import { isaborterror } from '../lib/utils';

export default function Navbar() {
  const {
    currentpage,
    setcurrentpage,
    playersource,
    setplayersource,
    clearhistory,
    clearprogress,
    clearmylist,
    clearcache,
    audiosettings,
    setaudiopanelopen,
    opendetail,
    setsearchquery,
    setfiltergenre,
    setsyncmodalopen,
    showtoast
  } = useApp();

  const [issolid, setissolid] = useState<boolean>(false);
  const [searchinput, setSearchinput] = useState<string>('');
  const [suggestions, setSuggestions] = useState<MediaItem[]>([]);
  const [showsuggest, setShowsuggest] = useState<boolean>(false);
  const [disclosure, setDisclosure] = useState<'account' | 'filter' | 'mobile' | null>(null);
  const showaccount = disclosure === 'account';
  const showfilter = disclosure === 'filter';
  const showmobilemenu = disclosure === 'mobile';
  const opener = useRef<HTMLButtonElement | null>(null);
  const firstitem = useRef<HTMLButtonElement>(null);
  const [searchopen, setSearchopen] = useState<boolean>(false);

  const suggesttimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suggestctrl = useRef<AbortController | null>(null);
  const navref = useRef<HTMLDivElement>(null);
  const searchinputref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setissolid(window.scrollY > 10);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    return () => {
      if (suggesttimer.current) clearTimeout(suggesttimer.current);
      if (suggestctrl.current) suggestctrl.current.abort();
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navref.current && !navref.current.contains(e.target as Node)) {
        setDisclosure(null);
        setShowsuggest(false);
        if (!searchinputref.current?.value.trim()) setSearchopen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  useEffect(() => {
    if (showfilter || showmobilemenu) firstitem.current?.focus();
  }, [showfilter, showmobilemenu]);

  const toggleDisclosure = (next: 'account' | 'filter' | 'mobile', trigger: HTMLButtonElement) => {
    opener.current = trigger;
    setDisclosure(open => open === next ? null : next);
  };

  const closeDisclosure = () => {
    setDisclosure(null);
    opener.current?.focus();
  };

  const handleSearchInput = (val: string) => {
    setSearchinput(val);
    if (suggesttimer.current) clearTimeout(suggesttimer.current);
    if (suggestctrl.current) suggestctrl.current.abort();

    if (!val.trim()) {
      setSuggestions([]);
      setShowsuggest(false);
      return;
    }

    suggesttimer.current = setTimeout(async () => {
      const ctrl = new AbortController();
      suggestctrl.current = ctrl;
      try {
        const res = await fetchtmdb<TmdbListResponse>('/search/multi', { query: val.trim() }, ctrl.signal);
        const items = normlist(res.results);
        setSuggestions(items.slice(0, 6));
        setShowsuggest(items.length > 0);
      } catch (error) {
        if (!isaborterror(error)) {
          setSuggestions([]);
          setShowsuggest(false);
        }
      }
    }, 250);
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (searchinput.trim()) {
      setsearchquery(searchinput.trim());
      setfiltergenre(null);
      setcurrentpage('search');
      setShowsuggest(false);
    }
  };

  const clearSearch = () => {
    setSearchinput('');
    setSuggestions([]);
    setShowsuggest(false);
    if (currentpage === 'search') {
      setsearchquery('');
      setcurrentpage('home');
    }
  };

  const selectGenre = (g: { id: number; name: string }) => {
    setfiltergenre(g);
    setsearchquery('');
    setcurrentpage('filter');
    closeDisclosure();
  };

  const togglePlayerSource = () => {
    const sources: VideoSource[] = ['videasy', 'vidking', 'vyla'];
    const idx = sources.indexOf(playersource);
    const next = sources[(idx + 1) % sources.length];
    setplayersource(next);
    showtoast(`Đã chuyển sang trình phát: ${next === 'videasy' ? 'VidEasy' : next === 'vidking' ? 'VidKing' : 'Vyla'}`);
  };

  const playerlabel = playersource === 'vidking' ? 'VidKing' : playersource === 'vyla' ? 'Vyla' : 'VidEasy';

  return (
    <div ref={navref} onKeyDown={e => {
      if (disclosure && e.key === 'Escape') {
        e.stopPropagation();
        closeDisclosure();
      }
    }}>
      <nav aria-label="Điều hướng chính" id="navbar" className={issolid ? 'solid' : ''}>
        <div className="nav-left">
          <button
            type="button"
            aria-label="VERT"
            className="logo"
            id="logo-btn"
            onClick={() => {
              setsearchquery('');
              setfiltergenre(null);
              setcurrentpage('home');
            }}
          >
            <span className="logo-v">V</span>ERT
          </button>
          <ul className="nav-links" id="nav-links">
            <li>
              <button type="button"
                aria-current={currentpage === 'home' ? 'page' : undefined}
                className={`nav-link ${currentpage === 'home' ? 'active' : ''}`}
                onClick={() => {
                  setsearchquery('');
                  setfiltergenre(null);
                  setcurrentpage('home');
                }}
              >
                Trang chủ
              </button>
            </li>
            <li>
              <button type="button"
                aria-current={currentpage === 'movies' ? 'page' : undefined}
                className={`nav-link ${currentpage === 'movies' ? 'active' : ''}`}
                onClick={() => {
                  setsearchquery('');
                  setfiltergenre(null);
                  setcurrentpage('movies');
                }}
              >
                Phim lẻ
              </button>
            </li>
            <li>
              <button type="button"
                aria-current={currentpage === 'tv' ? 'page' : undefined}
                className={`nav-link ${currentpage === 'tv' ? 'active' : ''}`}
                onClick={() => {
                  setsearchquery('');
                  setfiltergenre(null);
                  setcurrentpage('tv');
                }}
              >
                Phim bộ
              </button>
            </li>
            <li className="nav-link-dropdown" id="filter-wrapper">
              <button type="button" aria-expanded={showfilter} aria-controls={showfilter ? 'filter-dropdown' : undefined}
                aria-current={currentpage === 'filter' ? 'page' : undefined}
                className={`nav-link ${currentpage === 'filter' ? 'active' : ''}`}
                onClick={e => toggleDisclosure('filter', e.currentTarget)}
              >
                Lọc{' '}
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M7 10l5 5 5-5z" />
                </svg>
              </button>
            </li>
            <li>
              <button type="button"
                aria-current={currentpage === 'mylist' ? 'page' : undefined}
                className={`nav-link ${currentpage === 'mylist' ? 'active' : ''}`}
                onClick={() => {
                  setcurrentpage('mylist');
                }}
              >
                Danh sách của tôi
              </button>
            </li>
          </ul>
          <button type="button" aria-expanded={showmobilemenu} aria-controls={showmobilemenu ? 'mobile-dropdown' : undefined}
            className="mobile-menu-btn"
            id="mobile-menu-btn"
            onClick={e => toggleDisclosure('mobile', e.currentTarget)}
          >
            <span>Duyệt</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 10l5 5 5-5z" />
            </svg>
          </button>
        </div>

        <div className="nav-right">
          <form className={`search-wrapper ${searchopen ? 'open' : ''}`} id="search-wrapper" onSubmit={handleSearchSubmit}>
            <button
              type="button"
              className="search-btn"
              id="search-btn"
              title="Tìm kiếm"
              onClick={() => {
                setSearchopen(prev => {
                  const next = !prev;
                  if (next) {
                    requestAnimationFrame(() => searchinputref.current?.focus());
                  }
                  return next;
                });
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="16.5" y1="16.5" x2="22" y2="22" />
              </svg>
            </button>
            <input
              type="text"
              id="search-input"
              ref={searchinputref}
              placeholder="Tên phim, diễn viên, thể loại"
              value={searchinput}
              onChange={e => handleSearchInput(e.target.value)}
              onFocus={() => {
                if (suggestions.length > 0) setShowsuggest(true);
              }}
              spellCheck={false}
              autoComplete="off"
            />
            {searchinput && (
              <button
                type="button"
                className="search-clear"
                id="search-clear"
                onClick={clearSearch}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
            {showsuggest && suggestions.length > 0 && (
              <div className="search-suggestions active" id="search-suggestions">
                {suggestions.map(s => (
                  <div
                    key={s.id}
                    className="suggest-item"
                    onClick={() => {
                      opendetail(s);
                      setShowsuggest(false);
                    }}
                  >
                    {s.poster ? (
                      <Image
                        src={s.poster}
                        alt={s.title}
                        className="suggest-poster"
                        width={36}
                        height={54}
                        sizes="36px"
                      />
                    ) : (
                      <div className="suggest-poster suggest-poster-empty" aria-hidden="true">VERT</div>
                    )}
                    <div className="suggest-info">
                      <div className="suggest-title">{s.title}</div>
                      <div className="suggest-meta">
                        <span className="sug-type">{s.type === 'tv' ? 'Phim bộ' : 'Phim lẻ'}</span>
                        {s.year ? ` · ${s.year}` : ''}
                        {s.rating ? ` · ${s.rating} ★` : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </form>

          <button className="nav-icon-btn" title="Thông báo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </button>

          <div className="nav-profile">
            <button
              type="button"
              className={`nav-avatar ${showaccount ? 'open' : ''}`}
              id="nav-avatar"
              aria-label="Hồ sơ"
              aria-expanded={showaccount}
              aria-controls={showaccount ? 'account-dropdown' : undefined}
              onClick={e => toggleDisclosure('account', e.currentTarget)}
            >
              <Image src="/avatar.svg" alt="" width={32} height={32} />
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="avatar-caret">
                <path d="M7 10l5 5 5-5z" />
              </svg>
            </button>

            {showaccount && (
              <div className="account-dropdown open" id="account-dropdown">
                <div className="account-header">
                  <Image
                    src="/avatar.svg"
                    alt="Hồ sơ"
                    width={40}
                    height={40}
                  />
                  <div className="account-info">
                    <span className="account-name">Người xem</span>
                    <span className="account-sub">Quản lý hồ sơ</span>
                  </div>
                </div>
                <div className="account-divider"></div>
                <button
                  className="account-item"
                  id="settings-clear-history"
                  onClick={() => {
                    clearhistory();
                    closeDisclosure();
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="1 4 1 10 7 10" />
                    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                  </svg>
                  <span>Xóa lịch sử xem</span>
                </button>
                <button
                  className="account-item"
                  id="settings-clear-progress"
                  onClick={() => {
                    clearprogress();
                    closeDisclosure();
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span>Xóa tiến độ xem</span>
                </button>
                <button
                  className="account-item"
                  id="settings-clear-list"
                  onClick={() => {
                    clearmylist();
                    closeDisclosure();
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                  </svg>
                  <span>Xóa danh sách của tôi</span>
                </button>
                <button
                  className="account-item"
                  id="settings-clear-cache"
                  onClick={() => {
                    clearcache();
                    closeDisclosure();
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zM11.5 12.5L16 8" />
                    <path d="M16 8l5-1-1 5" />
                  </svg>
                  <span>Xóa bộ nhớ đệm</span>
                </button>
                <button
                  className="account-item"
                  id="settings-sync"
                  onClick={() => {
                    setsyncmodalopen(true);
                    closeDisclosure();
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4v5h5" />
                    <path d="M20 20v-5h-5" />
                    <path d="M20.49 9A9 9 0 0 0 5.64 5.64L4 4m16 16l-1.64-1.64A9 9 0 0 1 3.51 15" />
                  </svg>
                  <span>Đồng bộ dữ liệu</span>
                </button>
                <button
                  className="account-item"
                  id="settings-toggle-player"
                  onClick={togglePlayerSource}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  <span>Trình phát: {playerlabel}</span>
                </button>
                <button
                  className="account-item"
                  id="settings-audio-panel"
                  onClick={() => {
                    setaudiopanelopen(true);
                    closeDisclosure();
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5 6 9H3v6h3l5 4V5z" />
                    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                    <path d="M18.5 5.5a9 9 0 0 1 0 13" />
                  </svg>
                  <span>Âm thanh chân thật: {audiosettings.enabled ? 'Bật' : 'Tắt'}</span>
                </button>
                <div className="account-divider"></div>
                <div className="account-version">v1.1.0 · Dữ liệu từ TMDB</div>
              </div>
            )}
          </div>
        </div>
      </nav>

      {showfilter && (
        <div className="filter-dropdown open" id="filter-dropdown">
          {GENRE_LIST.map((g, index) => (
            <button type="button" ref={index === 0 ? firstitem : undefined}
              key={g.id}
              className="filter-item"
              onClick={() => selectGenre(g)}
            >
              {g.name}
            </button>
          ))}
        </div>
      )}

      {showmobilemenu && (
        <div className="mobile-dropdown open" id="mobile-dropdown">
          <button type="button" ref={firstitem}
            aria-current={currentpage === 'home' ? 'page' : undefined}
            className={`mobile-dropdown-item ${currentpage === 'home' ? 'active' : ''}`}
            onClick={() => {
              setcurrentpage('home');
              closeDisclosure();
            }}
          >
            Trang chủ
          </button>
          <button type="button"
            aria-current={currentpage === 'filter' ? 'page' : undefined}
            className={`mobile-dropdown-item ${currentpage === 'filter' ? 'active' : ''}`}
            onClick={() => {
              setDisclosure('filter');
            }}
          >
            Lọc
          </button>
          <button type="button"
            aria-current={currentpage === 'movies' ? 'page' : undefined}
            className={`mobile-dropdown-item ${currentpage === 'movies' ? 'active' : ''}`}
            onClick={() => {
              setcurrentpage('movies');
              closeDisclosure();
            }}
          >
            Phim lẻ
          </button>
          <button type="button"
            aria-current={currentpage === 'tv' ? 'page' : undefined}
            className={`mobile-dropdown-item ${currentpage === 'tv' ? 'active' : ''}`}
            onClick={() => {
              setcurrentpage('tv');
              closeDisclosure();
            }}
          >
            Phim bộ
          </button>
          <button type="button"
            aria-current={currentpage === 'mylist' ? 'page' : undefined}
            className={`mobile-dropdown-item ${currentpage === 'mylist' ? 'active' : ''}`}
            onClick={() => {
              setcurrentpage('mylist');
              closeDisclosure();
            }}
          >
            Danh sách của tôi
          </button>
        </div>
      )}

      <nav aria-label="Điều hướng di động" className="mobile-bottom-nav" id="mobile-bottom-nav">
        <button type="button"
          aria-current={currentpage === 'home' ? 'page' : undefined}
          className={`bottom-nav-item ${currentpage === 'home' ? 'active' : ''}`}
          onClick={() => setcurrentpage('home')}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          </svg>
          <span>Trang chủ</span>
        </button>
        <button type="button"
          aria-current={currentpage === 'movies' ? 'page' : undefined}
          className={`bottom-nav-item ${currentpage === 'movies' ? 'active' : ''}`}
          onClick={() => setcurrentpage('movies')}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M7 5v14M17 5v14M3 9h4M17 9h4M3 15h4M17 15h4" />
          </svg>
          <span>Phim lẻ</span>
        </button>
        <button type="button"
          aria-current={currentpage === 'tv' ? 'page' : undefined}
          className={`bottom-nav-item ${currentpage === 'tv' ? 'active' : ''}`}
          onClick={() => setcurrentpage('tv')}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="2" y="6" width="20" height="13" rx="2" />
            <path d="m8 10 3 2.5L8 15v-5zM14 10h3M14 13h3M8 22h8" />
          </svg>
          <span>Phim bộ</span>
        </button>
        <button type="button"
          aria-current={currentpage === 'filter' ? 'page' : undefined}
          className={`bottom-nav-item ${currentpage === 'filter' ? 'active' : ''}`}
          aria-expanded={showfilter}
          aria-controls={showfilter ? 'filter-dropdown' : undefined}
          onClick={e => toggleDisclosure('filter', e.currentTarget)}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span>Lọc</span>
        </button>
        <button type="button"
          aria-current={currentpage === 'mylist' ? 'page' : undefined}
          className={`bottom-nav-item ${currentpage === 'mylist' ? 'active' : ''}`}
          onClick={() => setcurrentpage('mylist')}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          <span>Danh sách của tôi</span>
        </button>
      </nav>
    </div>
  );
}
