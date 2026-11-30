import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, Heart, Moon, Music2, Pause, Play, Sparkles, Stars, Volume2, X, Upload, ExternalLink } from 'lucide-react';
import './styles.css';
import './readability.css';

// A fresh response version ignores the previous accidental acceptance.
const START_KEY = 'clarice-alberti:our-beginning:v3';
const publicAsset = path => `${import.meta.env?.BASE_URL ?? './'}${path.replace(/^\/+/, '')}`;
const CHAPTERS = [
  ['surpresa', 'Uma surpresa'], ['universo', 'Meu universo'],
  ['detalhes', 'Cada detalhe seu'], ['lua', 'Nossa Lua'], ['pedido', 'Uma pergunta'],
];
const universeText = 'Clarice, em um universo cheio de bilhões de pessoas, de infinitas possibilidades e caminhos diferentes...\n\nDe alguma forma, a vida fez nossos caminhos se cruzarem.\n\nE, entre todas as estrelas desse universo, foi você quem mais brilhou para mim.\n\nSe eu pudesse escolher qualquer lugar do universo para estar, escolheria aquele em que você estivesse comigo.';

function readBeginning() {
  try {
    const value = Number(localStorage.getItem(START_KEY));
    return value > 0 && value <= Date.now() ? value : null;
  } catch { return null; }
}

function goTo(id) {
  const element = document.getElementById(id);
  element?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  element?.focus({ preventScroll: true });
}

function Starfield({ celebration }) {
  const canvasRef = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let width, height, frame, stars = [], running = true;
    const resize = () => {
      width = innerWidth; height = innerHeight;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = width * dpr; canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.min(Math.round(width / 8), 155) }, () => ({
        x: Math.random() * width, y: Math.random() * height,
        r: Math.random() * 1.1 + 0.3, phase: Math.random() * Math.PI * 2,
        speed: 0.06 + Math.random() * 0.12,
      }));
    };
    resize();
    const draw = time => {
      ctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        const alpha = reduced ? 0.5 : 0.22 + (Math.sin(time * 0.0007 + star.phase) + 1) * 0.3;
        ctx.fillStyle = `rgba(${celebration ? '255,183,218' : '223,217,255'},${alpha})`;
        ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2); ctx.fill();
        if (!reduced) star.y = (star.y - star.speed + height) % height;
      }
      if (!reduced && running) frame = requestAnimationFrame(draw);
    };
    const visibility = () => {
      running = !document.hidden;
      cancelAnimationFrame(frame);
      if (running) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', visibility);
    return () => { running = false; cancelAnimationFrame(frame); window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', visibility); };
  }, [reduced, celebration]);
  return <canvas ref={canvasRef} className="starfield" aria-hidden="true" />;
}

function Reveal({ children, delay = 0, className = '' }) {
  const reduced = useReducedMotion();
  return <motion.div className={className} initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 24 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.85, delay, ease: [0.22, 1, 0.36, 1] }} viewport={{ once: true, amount: 0.15 }}>{children}</motion.div>;
}

function ChapterLabel({ number, children }) {
  return <div className="chapter-label"><span>{number}</span><i />{children}</div>;
}

function Typewriter() {
  const ref = useRef(null);
  const active = useInView(ref, { once: true, amount: 0.15 });
  const reduced = useReducedMotion();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (reduced) { setCount(universeText.length); return; }
    let interval = setInterval(() => setCount(n => {
      if (n >= universeText.length) clearInterval(interval);
      return Math.min(n + 3, universeText.length);
    }), 22);
    return () => clearInterval(interval);
  }, [active, reduced]);
  return <div ref={ref} className="typewriter-wrap">
    <p className="sr-only">{universeText}</p>
    <p className="typewriter-ghost" aria-hidden="true">{universeText}</p>
    <p className="typewriter-text" aria-hidden="true">{universeText.slice(0, count)}{count < universeText.length && <span className="typing-cursor">|</span>}</p>
    {active && count < universeText.length && <button className="read-all" onClick={() => setCount(universeText.length)}>Ler com calma, sem animação <ArrowRight size={12} /></button>}
  </div>;
}

function openAudioDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('our-universe-audio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('music');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function useMusic() {
  const audio = useRef(null);
  const youtube = useRef(null);
  const youtubeReady = useRef(false);
  const wantsPlayback = useRef(false);
  const fade = useRef(null);
  const objectUrl = useRef(null);
  const [source, setSource] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [panel, setPanel] = useState(false);
  const [dockVisible, setDockVisible] = useState(false);
  const playYouTube = useCallback(() => {
    wantsPlayback.current = true; setDockVisible(true);
    if (!youtubeReady.current) return;
    clearInterval(fade.current);
    youtube.current.setVolume(0); youtube.current.playVideo();
  }, []);
  useEffect(() => {
    let disposed = false;
    const init = () => {
      if (disposed || youtube.current) return;
      youtube.current = new window.YT.Player('official-youtube-player', {
        width: '100%', height: '200', videoId: 'KvMY1uzSC1E',
        playerVars: { playsinline: 1, rel: 0, origin: location.origin, loop: 1, playlist: 'KvMY1uzSC1E' },
        events: {
          onReady: event => {
            youtubeReady.current = true;
            event.target.getIframe().title = 'Clipe oficial: I Really Want to Stay at Your House';
            if (wantsPlayback.current) { event.target.setVolume(0); event.target.playVideo(); }
          },
          onStateChange: event => {
            if (audio.current?.src) return;
            if (event.data === 1) {
              wantsPlayback.current = true; setPlaying(true); setError(''); setDockVisible(true);
              clearInterval(fade.current);
              if (event.target.getVolume() < 65) fade.current = setInterval(() => {
                if (!youtubeReady.current) { clearInterval(fade.current); return; }
                const volume = Math.min(65, event.target.getVolume() + 3);
                event.target.setVolume(volume);
                if (volume >= 65) clearInterval(fade.current);
              }, 100);
            }
            if (event.data === 2 || event.data === 0) { setPlaying(false); clearInterval(fade.current); }
          },
          onAutoplayBlocked: () => { setPlaying(false); setError('Toque no play do vídeo para ouvir nossa música.'); },
          onError: () => { setPlaying(false); setError('O YouTube não está disponível aqui. Você pode abrir o clipe oficial ou escolher um áudio.'); },
        },
      });
    };
    if (window.YT?.Player) init();
    else {
      window.onYouTubeIframeAPIReady = init;
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api'; script.async = true;
      script.onerror = () => { if (!disposed) setError('O player não carregou. Abra o clipe oficial para ouvir.'); };
      document.head.appendChild(script);
    }
    return () => { disposed = true; youtubeReady.current = false; youtube.current?.destroy(); };
  }, []);
  useEffect(() => {
    audio.current = new Audio();
    audio.current.loop = true;
    const onError = () => { setError('Não consegui abrir esse áudio. Você pode escolher outro arquivo.'); setPlaying(false); };
    const onPause = () => setPlaying(false);
    audio.current.addEventListener('error', onError);
    audio.current.addEventListener('pause', onPause);
    let disposed = false;
    (async () => {
      try {
        const config = await fetch(publicAsset('audio/config.json')).then(r => r.json());
        if (config.src) { if (!disposed) { audio.current.src = /^(https?:|blob:|data:)/.test(config.src) ? config.src : publicAsset(config.src); setSource('included'); } return; }
        if (!disposed) setSource('youtube');
        const db = await openAudioDB();
        const req = db.transaction('music').objectStore('music').get('song');
        req.onsuccess = () => {
          if (!disposed && req.result) {
            objectUrl.current = URL.createObjectURL(req.result);
            audio.current.src = objectUrl.current; setSource('local');
          }
          db.close();
        };
        req.onerror = () => db.close();
      } catch { if (!disposed) setSource('youtube'); }
      finally { if (!disposed) setLoading(false); }
    })();
    return () => {
      disposed = true; clearInterval(fade.current);
      audio.current.pause(); audio.current.removeEventListener('error', onError);
      audio.current.removeEventListener('pause', onPause);
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, []);
  const play = useCallback(async () => {
    if (!audio.current?.src) { playYouTube(); return; }
    try {
      clearInterval(fade.current); audio.current.volume = 0;
      await audio.current.play(); setPlaying(true); setError('');
      fade.current = setInterval(() => {
        if (!audio.current || audio.current.paused) { clearInterval(fade.current); return; }
        audio.current.volume = Math.min(0.65, audio.current.volume + 0.025);
        if (audio.current.volume >= 0.65) clearInterval(fade.current);
      }, 90);
    } catch { setPlaying(false); setError('Toque em reproduzir para começar a música.'); }
  }, [playYouTube]);
  const toggle = () => {
    if (source === 'youtube' || !audio.current?.src) {
      if (playing) { wantsPlayback.current = false; clearInterval(fade.current); youtube.current?.pauseVideo?.(); setPlaying(false); }
      else playYouTube();
    } else if (playing) { clearInterval(fade.current); audio.current.pause(); } else play();
  };
  const closeDock = () => { wantsPlayback.current = false; clearInterval(fade.current); youtube.current?.pauseVideo?.(); setPlaying(false); setDockVisible(false); };
  const upload = async file => {
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(file.name)) { setError('Escolha um arquivo de áudio, como MP3 ou M4A.'); return; }
    if (file.size > 100 * 1024 * 1024) { setError('Escolha um áudio com até 100 MB.'); return; }
    clearInterval(fade.current); audio.current.pause();
    wantsPlayback.current = false; youtube.current?.pauseVideo?.(); setDockVisible(false);
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = URL.createObjectURL(file);
    audio.current.src = objectUrl.current; setSource('local'); setError('');
    play();
    try {
      const db = await openAudioDB();
      const transaction = db.transaction('music', 'readwrite');
      transaction.objectStore('music').put(file, 'song');
      transaction.oncomplete = () => db.close();
      transaction.onerror = () => db.close();
    } catch { /* Playback also works without browser storage. */ }
  };
  return { source, playing, error, loading, panel, setPanel, play, toggle, upload, dockVisible, closeDock };
}

function Modal({ children, close, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const modal = ref.current;
    const focusable = () => [...modal.querySelectorAll('button, a[href], input, [tabindex="0"]')].filter(el => !el.disabled);
    focusable()[0]?.focus();
    const keyDown = e => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const items = focusable(), first = items[0], last = items.at(-1);
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', keyDown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', keyDown); previouslyFocused?.focus(); };
  }, [close]);
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <motion.div className="modal-card" ref={ref} role="dialog" aria-modal="true" aria-label={label} initial={{ y: 20, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 15, opacity: 0 }}>
      <button className="modal-close icon-button" onClick={close} aria-label="Fechar"><X size={19} /></button>{children}
    </motion.div>
  </motion.div>;
}

function MusicPanel({ music, close }) {
  return <Modal close={close} label="A trilha da nossa história">
    <div className="modal-emblem"><Music2 size={26} /></div>
    <span className="eyebrow">UMA MÚSICA, UM UNIVERSO INTEIRO</span>
    <h2>A trilha da<br /><em>nossa história.</em></h2>
    <p className="track-name">I Really Want to Stay at Your House</p>
    <p className="track-artist">Rosa Walton & Hallie Coggins</p>
    {music.source && <button className="button primary w-full justify-center" onClick={music.toggle}>{music.playing ? <Pause size={16} /> : <Play size={16} />}{music.playing ? 'Pausar nossa música' : 'Reproduzir nossa música'}</button>}
    <label className="button secondary upload-button"><Upload size={16} />{music.source ? 'Escolher outro áudio' : 'Escolher arquivo de áudio'}<input type="file" accept="audio/*,.mp3,.m4a,.ogg" onChange={e => music.upload(e.target.files[0])} /></label>
    <p className="audio-hint">Você também pode usar um arquivo autorizado. Ele fica salvo apenas neste navegador.</p>
    <a className="official-link" href="https://www.youtube.com/watch?v=KvMY1uzSC1E" target="_blank" rel="noopener noreferrer">Abrir clipe oficial <ExternalLink size={12} /></a>
    <p className="audio-error" role="status">{music.error}</p>
  </Modal>;
}

function Counter({ since }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const seconds = Math.max(0, Math.floor((now - since) / 1000));
  const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  return <div className="counter" role="timer" aria-label="Tempo desde o começo do nosso namoro">{values.map((value, index) => <React.Fragment key={index}>{index > 0 && <span className="counter-colon" aria-hidden="true">:</span>}<div><span className="counter-value">{String(value).padStart(2, '0')}</span><span className="counter-label">{['dias', 'horas', 'minutos', 'segundos'][index]}</span></div></React.Fragment>)}</div>;
}

function Celebration({ since, replay }) {
  const reduced = useReducedMotion();
  const [confetti, setConfetti] = useState(!reduced);
  const [storageAvailable, setStorageAvailable] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setConfetti(false), 6500);
    try { setStorageAvailable(Number(localStorage.getItem(START_KEY)) === since); } catch { setStorageAvailable(false); }
    return () => clearTimeout(timer);
  }, [since]);
  return <section id="sim" className="celebration chapter-section" tabIndex={-1}>
    {confetti && <div className="confetti" aria-hidden="true">{Array.from({ length: 65 }, (_, i) => <i key={i} style={{ '--x': `${(i * 37.7) % 100}%`, '--delay': `${(i % 11) * 0.12}s`, '--rotation': `${i * 31}deg`, '--color': ['#f7a6ca', '#d1b3ff', '#b7e4ff', '#fff3da'][i % 4], '--drift': `${(i % 2 ? 1 : -1) * (i % 7) * 30}px` }}>{i % 5 === 0 ? '♥' : ''}</i>)}</div>}
    <Reveal className="celebration-content">
      <div className="meeting-hearts" aria-hidden="true"><Heart className="heart-left" /><Heart className="heart-right" /><Heart className="big-heart" fill="currentColor" /></div>
      <span className="eyebrow pink">ELA DISSE SIM!!! ♡</span>
      <h2>Clarice <span>&</span> Alberti</h2>
      <p className="celebration-subtitle">O começo da nossa história. 💗</p>
      <p className="celebration-promise">Eu prometo fazer o possível para te ver feliz e cuidar do que estamos começando juntos.</p>
      <div className="since-label"><span />NOSSO INFINITO COMEÇOU HÁ<span /></div>
      <Counter since={since} />
      <p className="beginning-date">Desde {new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(since)}</p>
      {!storageAvailable && <p className="audio-hint">O navegador não permitiu salvar a data. O contador continuará nesta visita.</p>}
      <button className="text-button" onClick={replay}><ArrowLeft size={15} />Rever nossa história</button>
    </Reveal>
  </section>;
}

function Proposal({ onAccept, onThink, accepted, onBeginning }) {
  const ref = useRef(null);
  const visible = useInView(ref, { once: true, amount: 0.45 });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!visible) return;
    const timeout = setTimeout(() => setReady(true), 3000);
    return () => clearTimeout(timeout);
  }, [visible]);
  return <section id="pedido" data-chapter="4" className="proposal chapter-section" tabIndex={-1}>
    <div className="proposal-orbit orbit-one" aria-hidden="true" /><div className="proposal-orbit orbit-two" aria-hidden="true" />
    <span className="shooting-star" aria-hidden="true" />
    <Reveal><ChapterLabel number="05">O GRANDE PEDIDO</ChapterLabel><div className="proposal-intro" ref={ref}>
      <p className="serif-intro">Clarice...</p>
      <p>Eu quero estar ao seu lado nos dias bons, nos dias difíceis,<br className="desktop-break" /> nas aventuras e até nos momentos mais bobos.</p>
      <p>Quero criar memórias com você, rir com você<br className="desktop-break" /> e descobrir o que o futuro reserva para nós.</p>
      <p className="proposal-lead">Então, eu, Alberti, tenho uma pergunta muito importante...</p>
    </div></Reveal>
    <div className="question-space" aria-live="polite">
      <AnimatePresence mode="wait">{ready ? <motion.div key="question" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.3 }}>
        <div className="tiny-heart"><Heart size={21} /></div>
        <h2>Clarice, quer<br /><em>namorar comigo?</em></h2>
        <div className="proposal-actions">{accepted ? <button className="button primary yes-button" onClick={onBeginning}>Nosso começo <Heart size={17} /></button> : <><button className="button primary yes-button" onClick={onAccept}>SIMMMM! <Heart size={18} fill="currentColor" /></button><button className="button secondary" onClick={onThink}>Preciso pensar <Heart size={16} /></button></>}</div>
        <p className="little-note">Com todo o meu carinho, no seu tempo. Sempre.</p>
      </motion.div> : <motion.div className="suspense" key="suspense" exit={{ opacity: 0 }}><span /><span /><span /><p>Tem coisas que fazem o coração acelerar.</p></motion.div>}</AnimatePresence>
    </div>
  </section>;
}

const details = [
  { icon: Heart, title: 'Seu sorriso', number: '01', text: 'Tem alguma coisa no seu sorriso que consegue melhorar até os meus dias mais difíceis.' },
  { icon: Sparkles, title: 'Seu jeito', number: '02', text: 'São os pequenos detalhes do seu jeito que fazem você ser tão especial para mim.' },
  { icon: Moon, title: 'Sua presença', number: '03', text: 'Não importa onde a gente esteja. Quando estou com você, qualquer lugar parece melhor.' },
  { icon: Stars, title: 'Você', number: '04', text: 'Eu poderia escrever mil coisas bonitas, mas nenhuma seria suficiente para explicar o quanto você é especial.' },
];

function App() {
  const [beginning, setBeginning] = useState(readBeginning);
  const [started, setStarted] = useState(Boolean(beginning));
  const [chapter, setChapter] = useState(0);
  const [thinking, setThinking] = useState(false);
  const music = useMusic();
  const closeMusic = useCallback(() => music.setPanel(false), [music.setPanel]);
  const closeThinking = useCallback(() => setThinking(false), []);
  useEffect(() => {
    if (beginning) { const timer = setTimeout(() => goTo('sim'), 350); return () => clearTimeout(timer); }
  }, []);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) setChapter(Number(entry.target.dataset.chapter));
    }, { rootMargin: '-35% 0px -35% 0px', threshold: 0 });
    document.querySelectorAll('[data-chapter]').forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, [started]);
  const start = () => {
    setStarted(true); music.play();
    setTimeout(() => goTo('universo'), 80);
  };
  const accept = () => {
    const date = beginning || Date.now();
    try { localStorage.setItem(START_KEY, String(date)); } catch { /* The counter still works during this visit. */ }
    setBeginning(date);
    setTimeout(() => goTo('sim'), 80);
  };
  return <>
    <a className="skip-link" href="#main">Ir para a história</a>
    <Starfield celebration={Boolean(beginning)} />
    <header className="site-header">
      <a href="#surpresa" className="wordmark" aria-label="Clarice e Alberti, início"><span>A</span><span className="wordmark-star">✧</span><span>C</span><i /><span className="wordmark-caption">NOSSO PEQUENO UNIVERSO</span></a>
      <span className="header-note">Algumas histórias estão escritas nas estrelas.</span>
      <button className={`music-toggle ${music.playing ? 'is-playing' : ''}`} onClick={music.toggle} aria-label={music.source ? music.playing ? 'Pausar música' : 'Reproduzir música' : 'Configurar música'}>
        {music.playing ? <span className="equalizer" aria-hidden="true"><i /><i /><i /><i /></span> : <Music2 size={15} />}<span>{music.playing ? 'Nossa música' : 'Nossa trilha'}</span>{music.source && (music.playing ? <Pause size={12} /> : <Play size={12} />)}
      </button>
    </header>
    {started && <nav className="chapter-nav" aria-label="Capítulos da nossa história">{CHAPTERS.map(([id, title], index) => <button key={id} onClick={() => goTo(id)} className={chapter === index ? 'active' : ''} aria-label={`${index + 1}. ${title}`} aria-current={chapter === index ? 'step' : undefined}><span>{title}</span><i /></button>)}</nav>}
    <main id="main">
      <section id="surpresa" data-chapter="0" className="hero" tabIndex={-1}>
        <div className="hero-image" aria-hidden="true" /><div className="hero-vignette" aria-hidden="true" />
        <div className="hero-orbit" aria-hidden="true" />
        <div className="hero-content">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.3, delay: 0.2 }} className="hero-kicker"><span className="glow-dot" />DE ALBERTI, PARA O MEU UNIVERSO</motion.div>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.4, delay: 0.5 }}>Oi, <em>Clarice...</em><span className="title-sparkle" aria-hidden="true">✧</span></motion.h1>
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, delay: 1.4 }} className="hero-letter"><p>Tem uma coisa que eu queria te dizer<br className="desktop-break" /> há muito tempo.</p><p>Mas achei que você merecia algo mais especial<br className="desktop-break" /> do que uma simples mensagem.</p></motion.div>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 2 }} className="hero-cta-wrap"><button className="button primary hero-cta" onClick={start}><Heart size={16} />Começar nossa história<ArrowRight size={17} /></button><span className="hero-small-note">Um instante. Um universo. Nós dois.</span></motion.div>
        </div>
        <div className="scene-caption"><span className="caption-line" /><span>ATÉ A LUA.<br /><strong>SE FOR COM VOCÊ.</strong></span><Moon size={17} /></div>
        <div className="hero-bottom"><span>UMA HISTÓRIA QUE COMEÇA COM VOCÊ</span><button onClick={started ? () => goTo('universo') : start} aria-label="Explorar nossa história"><ArrowDown size={16} /></button><span>FEITO COM AMOR, POR ALBERTI <Heart size={10} /></span></div>
        <div className="floating-heart heart-a" aria-hidden="true">♡</div><div className="floating-heart heart-b" aria-hidden="true">♡</div>
      </section>
      {started && <>
        <section id="universo" data-chapter="1" className="universe chapter-section" tabIndex={-1}>
          <div className="universe-art" aria-hidden="true"><div className="moon-sphere" /><div className="moon-ring ring-a" /><div className="moon-ring ring-b" /><span className="moon-coordinate">23° 26′ • O MEU LUGAR É COM VOCÊ</span><span className="moon-cross cross-a">+</span><span className="moon-cross cross-b">+</span></div>
          <div className="universe-copy"><Reveal><ChapterLabel number="02">MEU UNIVERSO</ChapterLabel><h2>Entre todas as estrelas,<br /><em>eu escolheria você.</em></h2></Reveal><Typewriter /><Reveal><button className="text-button" onClick={() => goTo('detalhes')}>Continuar <ArrowDown size={16} /></button></Reveal></div>
        </section>
        <section id="detalhes" data-chapter="2" className="details chapter-section" tabIndex={-1}>
          <Reveal className="section-heading"><ChapterLabel number="03">O QUE VOCÊ SIGNIFICA PARA MIM</ChapterLabel><h2>É sobre os detalhes.<br /><em>Todos os seus.</em></h2><p>As pequenas coisas que, juntas, fazem você ser o meu lugar favorito.</p></Reveal>
          <div className="details-grid">{details.map(({ icon: Icon, title, number, text }, i) => <Reveal delay={i * 0.08} key={title}><article className={`detail-card card-${i}`}><div className="card-top"><span className="detail-icon"><Icon size={24} strokeWidth={1.25} /></span><span className="detail-number">{number} / 04</span></div><h3>{title}</h3><p>{text}</p><span className="card-star" aria-hidden="true">✧</span></article></Reveal>)}</div>
          <Reveal><p className="details-bottom"><span />Você faz o simples ser extraordinário.<span /></p></Reveal>
          <Reveal className="our-drawing">
            <figure className="drawing-frame">
              <img src={publicAsset('images/clarice-alberti-desenho.png')} alt="Desenho de Clarice e Alberti sorrindo, com as bochechas rosadas e um coração entre os dois." width="373" height="286" loading="lazy" decoding="async" />
              <figcaption>Clarice & Alberti <Heart size={20} strokeWidth={1.3} aria-hidden="true" /></figcaption>
            </figure>
            <div className="drawing-note">
              <span className="eyebrow">UM PEDACINHO DE NÓS</span>
              <h3>A gente,<br /><em>do nosso jeitinho.</em></h3>
              <p>Tem um universo inteiro nos pequenos detalhes. E um dos meus favoritos é esse aqui: nós dois.</p>
              <span className="drawing-signature">Dois sorrisos. Um coração.</span>
            </div>
          </Reveal>
          <button className="text-button mx-auto" onClick={() => goTo('lua')}>Vamos até a Lua? <ArrowRight size={15} /></button>
        </section>
        <section id="lua" data-chapter="3" className="our-moon chapter-section" tabIndex={-1}>
          <div className="moon-scene" role="img" aria-label="David Martinez e Lucy, de Cyberpunk: Edgerunners, sentados juntos na superfície da Lua, olhando a Terra azul no céu estrelado." />
          <div className="moon-scene-shade" aria-hidden="true" />
          <Reveal className="moon-letter"><ChapterLabel number="04">NOSSA LUA</ChapterLabel><h2>Eu não posso<br />te prometer <em>a Lua...</em></h2><p>Mas posso prometer que vou fazer o possível para transformar até os dias mais simples em momentos especiais.</p><p>Porque, para mim, o mais importante nunca foi o lugar.<br />Sempre foi com quem eu queria estar.</p><p className="moon-declaration">E essa pessoa é você. <Heart size={20} /></p><button className="text-button" onClick={() => goTo('pedido')}>Tem só mais uma coisa... <ArrowRight size={16} /></button></Reveal>
          <div className="moon-scene-label"><span>DESTINO: NÓS DOIS</span><span>TERRA À VISTA. CORAÇÃO TAMBÉM.</span></div>
        </section>
        <Proposal onAccept={accept} onThink={() => setThinking(true)} accepted={Boolean(beginning)} onBeginning={() => goTo('sim')} />
        {beginning && <Celebration since={beginning} replay={() => goTo('surpresa')} />}
        <footer><a className="footer-mark" href="#surpresa">A <span>✧</span> C</a><p>De todas as possibilidades do universo, a minha favorita é a gente.</p><span>COM AMOR, ALBERTI <Heart size={12} /></span></footer>
      </>}
    </main>
    <aside className={`youtube-dock ${music.dockVisible ? 'dock-visible' : ''}`} aria-label="Nossa trilha, player oficial" aria-hidden={!music.dockVisible} inert={!music.dockVisible ? true : undefined}>
      <div className="dock-heading"><Music2 size={12} /><span>NOSSA TRILHA ♡</span><button onClick={() => music.setPanel(true)} aria-label="Opções de música"><Volume2 size={13} /></button><button onClick={music.closeDock} aria-label="Pausar e fechar player"><X size={15} /></button></div>
      <div id="official-youtube-player" />
      {music.error && <p className="dock-error" role="status">{music.error} <a href="https://www.youtube.com/watch?v=KvMY1uzSC1E" target="_blank" rel="noopener noreferrer">Abrir clipe <ExternalLink size={10} /></a></p>}
    </aside>
    <AnimatePresence>{music.panel && <MusicPanel music={music} close={closeMusic} />}{thinking && <Modal close={closeThinking} label="Tudo bem, Clarice"><div className="modal-emblem thinking-emblem"><Heart size={31} /></div><span className="eyebrow">O SEU TEMPO TAMBÉM É ESPECIAL</span><h2>Tudo bem,<br /><em>Clarice.</em></h2><p className="thinking-message">Não precisa responder agora. O que eu sinto por você é sincero, e quero que você fique confortável com qualquer decisão.</p><button className="button primary w-full justify-center" onClick={() => { setThinking(false); goTo('surpresa'); }}><ArrowLeft size={16} />Voltar para nossa história</button><p className="modal-signature">Com carinho, Alberti ♡</p></Modal>}</AnimatePresence>
  </>;
}

export default App;
