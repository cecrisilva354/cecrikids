import { useState } from 'react';
import { AZUL, VERMELHO, Logo, TopBar, Btn, Card, Field, MenuItem } from './components/ui';
import { DB, User, Student, Turma, DayEntry, Aviso, Codigo, Retirada, Marco, Role, KEY, HOJE, uid, gerarCodigo, emptyDB, seedDB, loadDB, saveDB, ROLE_LABEL, TIPOS_DIA, HUMORES } from './data';
import { entenderFala } from './fala';

type Nav = { s: string; p?: string };

export default function App() {
  const [db, setDb] = useState<DB>(() => loadDB());
  const [user, setUser] = useState<User | null>(null);
  const [stack, setStack] = useState<Nav[]>([{ s: 'home' }]);
  const [toast, setToast] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginRole, setLoginRole] = useState<Role>('responsavel');
  const [bioMsg, setBioMsg] = useState('');
  const [regRole, setRegRole] = useState<Role>('responsavel');
  const [reg, setReg] = useState({ name: '', email: '', password: '', code: '', phone: '', childName: '', childAge: '' });
  const [alunoForm, setAlunoForm] = useState<Partial<Student>>({});
  const [userForm, setUserForm] = useState<Partial<User>>({});
  const [turmaForm, setTurmaForm] = useState<Partial<Turma>>({});
  const [avisoForm, setAvisoForm] = useState<Partial<Aviso>>({});
  const [entry, setEntry] = useState<Partial<DayEntry>>({ tipo: 'Lanche', humor: '😊 Feliz', comeu: 'Tudo', dormiu: '—' });
  const [fala, setFala] = useState('');
  const [page, setPage] = useState(0);
  const [regStep, setRegStep] = useState(1);
  const [listening, setListening] = useState(false);
  const [ret, setRet] = useState({ studentId: '', por: '' });
  const [marcoForm, setMarcoForm] = useState<Partial<Marco>>({});

  const cur = stack[stack.length - 1];
  const go = (s: string, p?: string) => { setPage(0); setStack((st) => [...st, { s, p }]); };
  const back = () => { setPage(0); setStack((st) => (st.length > 1 ? st.slice(0, -1) : st[0]?.s === 'home' ? st : [{ s: 'home' }])); };
  const reset = (s: string) => { setPage(0); setStack([{ s }]); };
  const exit = () => { setUser(null); setStack([{ s: 'home' }]); };
  const update = (fn: (d: DB) => DB) => { setDb((prev) => { const n = fn(structuredClone(prev)); saveDB(n); return n; }); };
  const show = (t: string) => { setToast(t); setTimeout(() => setToast(''), 3500); };

  // v1.2 — sem rolagem: listas longas viram páginas (Anterior / Próxima),
  // nunca barra de rolagem.
  const paginar = <T,>(list: T[], por: number) => {
    const total = Math.max(1, Math.ceil(list.length / por));
    const p = Math.min(page, total - 1);
    return { items: list.slice(p * por, p * por + por), total, p };
  };
  const Pager = ({ total, p }: { total: number; p: number }) => total > 1 ? (
    <div className="flex items-center justify-between gap-2">
      <button disabled={p === 0} onClick={() => setPage(p - 1)} className="px-4 py-2 rounded-xl bg-white font-bold text-sm shadow disabled:opacity-40" style={{ color: AZUL }}>← Anterior</button>
      <span className="text-xs font-bold text-slate-500">Página {p + 1} de {total}</span>
      <button disabled={p >= total - 1} onClick={() => setPage(p + 1)} className="px-4 py-2 rounded-xl bg-white font-bold text-sm shadow disabled:opacity-40" style={{ color: AZUL }}>Próxima →</button>
    </div>
  ) : null;

  const seed = () => { const d = seedDB(); saveDB(d); setDb(d); show('Exemplo preenchido! Use os logins de exemplo abaixo.'); };
  const limpar = () => { const d = emptyDB(); saveDB(d); setDb(d); setUser(null); reset('home'); };

  const doLogin = (u: User) => { setUser(u); go(u.role === 'diretor' ? 'dir' : u.role === 'professora' ? 'prof' : 'pai'); show(`Bem-vindo(a), ${u.name.split(' ')[0]}!`); };

  const login = () => {
    const u = db.users.find((x) => x.email.trim().toLowerCase() === loginEmail.trim().toLowerCase() && x.password === loginPass);
    if (!u) { show('E-mail ou senha errados. Toque em "Preencher exemplo" e use um login de exemplo.'); return; }
    doLogin(u);
  };

  const entrarBio = (tipo: 'Biometria' | 'Rosto') => {
    setBioMsg(`${tipo}: lendo...`);
    setTimeout(() => {
      setBioMsg('');
      const pool = db.users.filter((x) => x.role === loginRole);
      const u = pool[0] || db.users[0];
      if (!u) { show('Ainda não há cadastro. Toque em "Preencher exemplo".'); return; }
      show(`${tipo} reconhecido — entrando como ${u.name}.`);
      doLogin(u);
    }, 1400);
  };

  const register = () => {
    if (!reg.name || !reg.email || !reg.password) { show('Preencha nome, e-mail e senha.'); return; }
    if (db.users.some((x) => x.email.toLowerCase() === reg.email.toLowerCase())) { show('Esse e-mail já está cadastrado. Toque em Entre.'); return; }
    const isFirstDirector = regRole === 'diretor' && !db.users.some((x) => x.role === 'diretor');
    if (!isFirstDirector) {
      const c = db.codigos.find((x) => x.code.trim().toUpperCase() === reg.code.trim().toUpperCase() && x.role === regRole && !x.usado);
      if (!c) { show('Código inválido ou já usado. Peça o código ao diretor.'); return; }
      update((d) => { const cc = d.codigos.find((x) => x.code === c.code); if (cc) { cc.usado = true; cc.usadoPor = reg.name; } return d; });
    }
    const id = uid();
    const nu: User = { id, name: reg.name, email: reg.email, password: reg.password, role: regRole, phone: reg.phone };
    let newStudent: Student | null = null;
    if (regRole === 'responsavel' && reg.childName) {
      newStudent = { id: uid(), name: reg.childName, age: Number(reg.childAge) || 3, turmaId: db.turmas[0]?.id || 't3', responsavelId: id, avatar: '🧒', cor: '#0B3D91', alergias: '', autorizados: [{ nome: reg.name, relacao: 'Responsável', codigo: 'RET-' + Math.floor(1000 + Math.random() * 9000) }] };
      nu.childId = newStudent.id;
    }
    update((d) => { d.users.push(nu); if (newStudent) d.students.push(newStudent); return d; });
    setReg({ name: '', email: '', password: '', code: '', phone: '', childName: '', childAge: '' });
    show(isFirstDirector ? 'Diretor cadastrado! Você é o administrador da escola.' : 'Cadastro feito! Agora toque em Entre.');
    go('login');
  };

  const turmaName = (id?: string) => db.turmas.find((t) => t.id === id)?.name || '—';
  const studentById = (id?: string) => db.students.find((s) => s.id === id);
  const myChild = user?.role === 'responsavel' ? studentById(user.childId) : undefined;
  const myTurmaStudents = user?.role === 'professora' ? db.students.filter((s) => s.turmaId === user.turmaId) : [];
  const entriesOf = (sid: string) => db.entries.filter((e) => e.studentId === sid && e.data === HOJE);

  // v1.2 — Registrar o dia por voz: a professora fala UMA fala só e o app
  // distribui cada parte para o campo certo (criança, momento, resumo, humor,
  // sono e alimentação). Usa o reconhecimento de voz do aparelho/navegador
  // (Web Speech API, pt-BR). Sem microfone, vale o campo único abaixo.
  const aplicarFala = (v: string, alunos: Student[]) => {
    setFala(v);
    if (!v.trim()) { setEntry((prev) => ({ ...prev, texto: '' })); return; }
    const e = entenderFala(v, alunos);
    setEntry((prev) => {
      const next = { ...prev };
      if (e.studentId) next.studentId = e.studentId;
      if (e.tipo) next.tipo = e.tipo;
      if (e.humor) next.humor = e.humor;
      if (e.comeu) next.comeu = e.comeu;
      if (e.dormiu) next.dormiu = e.dormiu;
      next.texto = e.texto;
      return next;
    });
  };

  const startListen = () => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: new () => { lang: string; onresult: ((e: { results: { transcript: string }[][] }) => void) | null; onerror: (() => void) | null; start: () => void; stop: () => void } };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) { show('Seu aparelho não tem fala automática aqui — digite a frase na caixinha abaixo.'); return; }
    try {
      const rec = new (SR as new () => { lang: string; onresult: ((e: { results: { transcript: string }[][] }) => void) | null; onerror: (() => void) | null; start: () => void; stop: () => void })();
      rec.lang = 'pt-BR';
      setListening(true);
      const alunos = myTurmaStudents.length ? myTurmaStudents : db.students;
      rec.onresult = (e) => {
        const t = e.results[0][0].transcript;
        setListening(false);
        aplicarFala(fala ? `${fala} ${t}` : t, alunos);
        show('Entendi! Confira os campos na próxima tela.');
      };
      rec.onerror = () => { setListening(false); show('Não consegui ouvir. Digite a frase na caixinha abaixo.'); };
      rec.start();
      setTimeout(() => { try { rec.stop(); } catch { /* ok */ } setListening(false); }, 15000);
    } catch { setListening(false); show('Fala não disponível — digite a frase na caixinha abaixo.'); }
  };

  const onPhoto = (f: File | undefined) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setEntry((e) => ({ ...e, foto: String(r.result) }));
    r.readAsDataURL(f);
  };

  const saveEntry = () => {
    if (!entry.studentId) { show('Escolha o aluno.'); return; }
    if (!entry.texto) { show('Fale ou digite o resumo do momento.'); return; }
    const now = new Date();
    const hora = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const ne: DayEntry = { id: uid(), studentId: entry.studentId, data: HOJE, hora, tipo: entry.tipo || 'Brincadeira', texto: entry.texto, foto: entry.foto || '', humor: entry.humor || '😊 Feliz', comeu: entry.comeu || '—', dormiu: entry.dormiu || '—' };
    update((d) => { d.entries.push(ne); return d; });
    setEntry({ tipo: 'Lanche', humor: '😊 Feliz', comeu: 'Tudo', dormiu: '—' });
    setFala('');
    show('Momento registrado! Os pais já podem ver.');
    reset('prof');
  };

  // v1.2 — a tela ocupa exatamente a altura do celular (h-dvh) e o conteúdo
  // nunca rola: o que sobra vai para outra tela ou para a próxima página.
  const wrap = (title: string, children: React.ReactNode, backTo?: boolean) => (
    <div className="h-dvh flex flex-col overflow-hidden" style={{ background: '#F1F5F9' }}>
      <TopBar title={title} onBack={back} onExit={user ? exit : undefined} showExit={!!user} />
      <div className="flex-1 min-h-0 overflow-hidden w-full px-4 pb-3 pt-3 space-y-2.5">{children}</div>
      {toast && <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-sm font-bold px-4 py-3 rounded-2xl shadow-lg max-w-[90%] text-center z-50">{toast}</div>}
      <p className="text-center text-[11px] text-slate-400 pb-3 shrink-0">CECRI KIDS • Divinópolis - MG • Educação com excelência e carinho</p>
    </div>
  );

  // ---------- TELA INICIAL ----------
  if (cur.s === 'home') {
    return (
      <div className="h-dvh flex flex-col overflow-hidden" style={{ background: `linear-gradient(180deg, ${AZUL} 0%, #0A2A66 55%, #fff 55%)` }}>
        <div className="flex-1 flex flex-col items-center justify-center px-6 pt-6 pb-4">
          <div className="bg-white rounded-[2rem] px-8 py-6 shadow-2xl"><Logo /></div>
          <p className="text-white font-bold mt-4 text-center">O dia do seu filho, ao vivo, na palma da mão.</p>
          <div className="flex gap-2 mt-3">
            <span className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full">📸 Foto + voz</span>
            <span className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full">🔒 Retirada segura</span>
            <span className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full">🌱 BNCC</span>
          </div>
        </div>
        <div className="bg-white rounded-t-[2rem] px-6 pt-6 pb-8 space-y-3 shadow-2xl">
          <Btn onClick={() => go('login')}>👉 Entre</Btn>
          <Btn onClick={() => go('reg-role')} color="vermelho">✏️ Cadastre</Btn>
          {!db.seeded && <Btn onClick={seed} color="verde">⭐ Preencher exemplo</Btn>}
          {db.seeded && <button onClick={seed} className="w-full text-sm font-bold text-slate-500 underline">Recarregar dados de exemplo</button>}
              <p className="text-center text-xs text-slate-400">CECRI KIDS • Divinópolis - MG</p>
        </div>
        {toast && <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-sm font-bold px-4 py-3 rounded-2xl shadow-lg max-w-[90%] text-center z-50">{toast}</div>}
      </div>
    );
  }

  // ---------- ENTRE / LOGIN ----------
  if (cur.s === 'login') {
    return wrap('Entrar', <>
      <Card>
        <div className="flex justify-center mb-3"><Logo size="sm" /></div>
        <div className="space-y-3">
          <div>
            <span className="text-sm font-bold" style={{ color: AZUL }}>Entrar como</span>
            <div className="grid grid-cols-3 gap-2 mt-1">
              {(['diretor', 'professora', 'responsavel'] as Role[]).map((r) => (
                <button key={r} onClick={() => setLoginRole(r)} className={`py-2 rounded-xl font-bold text-xs ${loginRole === r ? 'text-white' : 'bg-slate-100 text-slate-600'}`} style={loginRole === r ? { background: AZUL } : {}}>{ROLE_LABEL[r]}</button>
              ))}
            </div>
          </div>
          <Field label="E-mail" value={loginEmail} onChange={setLoginEmail} placeholder="seu@email.com" />
          <Field label="Senha" value={loginPass} onChange={setLoginPass} type="password" placeholder="••••••" />
          <Btn onClick={login}>Entrar</Btn>
        </div>
      </Card>
      <Card>
        <p className="font-black text-sm mb-2" style={{ color: AZUL }}>🔐 Entrada rápida</p>
        <div className="grid grid-cols-2 gap-2">
          <Btn onClick={() => entrarBio('Biometria')} color="branco">👆 Biometria</Btn>
          <Btn onClick={() => entrarBio('Rosto')} color="branco">🙂 Rosto</Btn>
        </div>
        {bioMsg && <p className="text-center font-bold text-sm mt-3 animate-pulse" style={{ color: AZUL }}>{bioMsg}</p>}
      </Card>
      {!db.seeded && <Btn onClick={seed} color="verde">⭐ Preencher exemplo</Btn>}
      {db.seeded && (
        <Card>
          <p className="font-black text-sm mb-2" style={{ color: AZUL }}>Logins de exemplo — senha 123456</p>
          <div className="grid grid-cols-3 gap-2">
            <button className="py-2 px-1 rounded-xl bg-slate-100 font-bold" onClick={() => { setLoginRole('diretor'); setLoginEmail('diretora@cecri.com.br'); setLoginPass('123456'); }}><span className="block text-xs">Diretora</span><span className="block text-[10px] font-normal text-slate-500 break-all">diretora@cecri.com.br</span></button>
            <button className="py-2 px-1 rounded-xl bg-slate-100 font-bold" onClick={() => { setLoginRole('professora'); setLoginEmail('ana@cecri.com.br'); setLoginPass('123456'); }}><span className="block text-xs">Professora</span><span className="block text-[10px] font-normal text-slate-500 break-all">ana@cecri.com.br</span></button>
            <button className="py-2 px-1 rounded-xl bg-slate-100 font-bold" onClick={() => { setLoginRole('responsavel'); setLoginEmail('pai.miguel@exemplo.com'); setLoginPass('123456'); }}><span className="block text-xs">Pai</span><span className="block text-[10px] font-normal text-slate-500 break-all">pai.miguel@exemplo.com</span></button>
          </div>
        </Card>
      )}
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  // ---------- CADASTRE: ESCOLHER PERFIL ----------
  if (cur.s === 'reg-role') {
    const firstDir = !db.users.some((x) => x.role === 'diretor');
    return wrap('Cadastre', <>
      <p className="text-center font-bold text-slate-600">Quem você é na escola?</p>
      <MenuItem icon="👩‍💼" title="Diretor" sub={firstDir ? 'Primeiro diretor: cadastra sem código e vira administrador' : 'Precisa do código do diretor'} onClick={() => { setRegRole('diretor'); setRegStep(1); go('reg-form'); }} color={VERMELHO} />
      <MenuItem icon="👩‍🏫" title="Professor" sub="Precisa do código CECRI-PROF do diretor" onClick={() => { setRegRole('professora'); setRegStep(1); go('reg-form'); }} />
      <MenuItem icon="👨‍👩‍👧" title="Responsável (pai / mãe)" sub="Precisa do código CECRI-RESP do diretor" onClick={() => { setRegRole('responsavel'); setRegStep(1); go('reg-form'); }} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  // ---------- CADASTRE: FORMULÁRIO (2 passos — 1 assunto por tela, sem rolar) ----------
  if (cur.s === 'reg-form') {
    const firstDir = regRole === 'diretor' && !db.users.some((x) => x.role === 'diretor');
    if (regStep === 1) {
      return wrap(`Cadastrar — ${ROLE_LABEL[regRole]} (1 de 2)`, <>
        <Card><div className="space-y-3">
          <Field label="Nome completo" value={reg.name} onChange={(v) => setReg({ ...reg, name: v })} placeholder="Seu nome" />
          <Field label="E-mail" value={reg.email} onChange={(v) => setReg({ ...reg, email: v })} placeholder="seu@email.com" />
          <Field label="Telefone / WhatsApp" value={reg.phone} onChange={(v) => setReg({ ...reg, phone: v })} placeholder="(37) 99999-9999" />
          <Field label="Senha" value={reg.password} onChange={(v) => setReg({ ...reg, password: v })} type="password" placeholder="Crie uma senha" />
          <Btn onClick={() => { if (!reg.name || !reg.email || !reg.password) { show('Preencha nome, e-mail e senha.'); return; } setRegStep(2); }}>Continuar →</Btn>
        </div></Card>
        <Btn onClick={back} color="cinza">← Voltar</Btn>
      </>, true);
    }
    return wrap(`Cadastrar — ${ROLE_LABEL[regRole]} (2 de 2)`, <>
      <Card><div className="space-y-3">
        {!firstDir && <Field label="Código do diretor" value={reg.code} onChange={(v) => setReg({ ...reg, code: v })} placeholder="CECRI-XXXX-0000" />}
        {firstDir && <p className="text-sm font-bold text-green-700 bg-green-50 rounded-xl p-3">✅ Você é o primeiro diretor — não precisa de código. Você será o administrador da escola.</p>}
        {regRole === 'responsavel' && <>
          <Field label="Nome do seu filho(a)" value={reg.childName} onChange={(v) => setReg({ ...reg, childName: v })} placeholder="Nome da criança" />
          <Field label="Idade do seu filho(a)" value={reg.childAge} onChange={(v) => setReg({ ...reg, childAge: v })} type="number" placeholder="Ex.: 3" />
        </>}
        <Btn onClick={register} color="verde">✅ Concluir cadastro</Btn>
      </div></Card>
      <p className="text-center text-sm text-slate-500">Depois do cadastro, toque em <b>Entre</b> na tela inicial.</p>
      <Btn onClick={() => setRegStep(1)} color="cinza">← Voltar</Btn>
    </>, true);
  }

  // ---------- PAINEL DO DIRETOR (compacto — cabe na tela, sem rolar) ----------
  if (cur.s === 'dir' && user) {
    return wrap('Painel da Diretora', <>
      <div className="bg-white rounded-2xl p-3 shadow flex items-center gap-3" style={{ border: '1px solid #E2E8F0' }}>
        <span className="text-3xl">👩‍💼</span>
        <div><p className="font-black text-base leading-tight" style={{ color: AZUL }}>{user.name}</p><p className="text-xs text-slate-500">Diretora • Administradora da escola</p></div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-white rounded-2xl py-2 shadow" style={{ border: '1px solid #E2E8F0' }}><p className="text-xl font-black leading-tight" style={{ color: AZUL }}>{db.students.length}</p><p className="text-[11px] font-bold text-slate-500">Alunos</p></div>
        <div className="bg-white rounded-2xl py-2 shadow" style={{ border: '1px solid #E2E8F0' }}><p className="text-xl font-black leading-tight" style={{ color: AZUL }}>{db.users.filter((u) => u.role === 'professora').length}</p><p className="text-[11px] font-bold text-slate-500">Professoras</p></div>
        <div className="bg-white rounded-2xl py-2 shadow" style={{ border: '1px solid #E2E8F0' }}><p className="text-xl font-black leading-tight" style={{ color: AZUL }}>{db.turmas.length}</p><p className="text-[11px] font-bold text-slate-500">Turmas</p></div>
      </div>
      <MenuItem icon="🧒" title="Alunos" sub="Ver, editar, excluir e criar aluno" onClick={() => go('dir-alunos')} />
      <MenuItem icon="👩‍🏫" title="Professoras" sub="Ver, editar, excluir e criar professora" onClick={() => go('dir-profs')} />
      <MenuItem icon="👨‍👩‍👧" title="Responsáveis" sub="Ver, editar, excluir e criar responsável" onClick={() => go('dir-resps')} />
      <MenuItem icon="🏫" title="Turmas" sub="Berçário ao Jardim II — editar e criar" onClick={() => go('dir-turmas')} />
      <MenuItem icon="🔑" title="Gerar código" sub="Código para professor, responsável e diretor" onClick={() => go('dir-codigos')} color={VERMELHO} />
      <MenuItem icon="📢" title="Avisos" sub="Aviso para todos, uma turma ou um aluno" onClick={() => go('dir-avisos')} />
      <MenuItem icon="➕" title="Mais opções" sub="Histórico e apagar dados de exemplo" onClick={() => go('dir-mais')} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>);
  }

  // ---------- DIRETOR: MAIS OPÇÕES ----------
  if (cur.s === 'dir-mais' && user) {
    return wrap('Mais opções', <>
      <MenuItem icon="🕘" title="Histórico" sub="Tudo que foi registrado no dia" onClick={() => go('historico')} />
      <Btn onClick={limpar} color="cinza">🗑️ Apagar dados de exemplo</Btn>
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>);
  }

  // ---------- DIRETOR: LISTAS COM EDITAR / EXCLUIR / + NOVO ----------
  if (cur.s === 'dir-alunos' && user) {
    const pg = paginar(db.students, 4);
    return wrap('Alunos', <>
      <Btn onClick={() => { setAlunoForm({ avatar: '🧒', cor: '#0B3D91', autorizados: [] }); go('aluno-form'); }} color="verde">＋ Novo aluno</Btn>
      {pg.items.map((a) => (
        <Card key={a.id}><div className="flex items-center gap-3">
          <span className="text-4xl">{a.avatar}</span>
          <div className="flex-1 min-w-0"><p className="font-black">{a.name}</p><p className="text-sm text-slate-500">{a.age} anos • {turmaName(a.turmaId)}{a.alergias ? ` • ⚠️ ${a.alergias}` : ''}</p></div>
          <div className="flex gap-1">
            <button className="px-3 py-2 rounded-xl bg-blue-100 font-bold text-xs" style={{ color: AZUL }} onClick={() => { setAlunoForm(a); go('aluno-form'); }}>Editar</button>
            <button className="px-3 py-2 rounded-xl bg-red-100 font-bold text-xs text-red-700" onClick={() => { if (confirm(`Excluir ${a.name}?`)) update((d) => { d.students = d.students.filter((x) => x.id !== a.id); return d; }); }}>Excluir</button>
          </div>
        </div></Card>
      ))}
      {db.students.length === 0 && <p className="text-center text-slate-500 font-bold">Nenhum aluno ainda. Toque em + Novo aluno.</p>}
      <Pager total={pg.total} p={pg.p} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  if (cur.s === 'dir-profs' && user) {
    const profs = db.users.filter((u) => u.role === 'professora');
    const pg = paginar(profs, 4);
    return wrap('Professoras', <>
      <Btn onClick={() => { setUserForm({ role: 'professora', password: '123456' }); go('user-form'); }} color="verde">＋ Nova professora</Btn>
      {pg.items.map((p) => (
        <Card key={p.id}><div className="flex items-center gap-3">
          <span className="text-4xl">👩‍🏫</span>
          <div className="flex-1 min-w-0"><p className="font-black">{p.name}</p><p className="text-sm text-slate-500">{p.email} • {turmaName(p.turmaId)}</p></div>
          <div className="flex gap-1">
            <button className="px-3 py-2 rounded-xl bg-blue-100 font-bold text-xs" style={{ color: AZUL }} onClick={() => { setUserForm(p); go('user-form'); }}>Editar</button>
            <button className="px-3 py-2 rounded-xl bg-red-100 font-bold text-xs text-red-700" onClick={() => { if (confirm(`Excluir ${p.name}?`)) update((d) => { d.users = d.users.filter((x) => x.id !== p.id); return d; }); }}>Excluir</button>
          </div>
        </div></Card>
      ))}
      <Pager total={pg.total} p={pg.p} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  if (cur.s === 'dir-resps' && user) {
    const resps = db.users.filter((u) => u.role === 'responsavel');
    const pg = paginar(resps, 4);
    return wrap('Responsáveis', <>
      <Btn onClick={() => { setUserForm({ role: 'responsavel', password: '123456' }); go('user-form'); }} color="verde">＋ Novo responsável</Btn>
      {pg.items.map((p) => (
        <Card key={p.id}><div className="flex items-center gap-3">
          <span className="text-4xl">👨‍👩‍👧</span>
          <div className="flex-1 min-w-0"><p className="font-black">{p.name}</p><p className="text-sm text-slate-500">{p.email} • Filho(a): {studentById(p.childId)?.name || '—'}</p></div>
          <div className="flex gap-1">
            <button className="px-3 py-2 rounded-xl bg-blue-100 font-bold text-xs" style={{ color: AZUL }} onClick={() => { setUserForm(p); go('user-form'); }}>Editar</button>
            <button className="px-3 py-2 rounded-xl bg-red-100 font-bold text-xs text-red-700" onClick={() => { if (confirm(`Excluir ${p.name}?`)) update((d) => { d.users = d.users.filter((x) => x.id !== p.id); return d; }); }}>Excluir</button>
          </div>
        </div></Card>
      ))}
      <Pager total={pg.total} p={pg.p} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  if (cur.s === 'dir-turmas' && user) {
    const pg = paginar(db.turmas, 4);
    return wrap('Turmas', <>
      <Btn onClick={() => { setTurmaForm({ cor: '#0B3D91' }); go('turma-form'); }} color="verde">＋ Nova turma</Btn>
      {pg.items.map((t) => (
        <Card key={t.id}><div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl shrink-0" style={{ background: t.cor }} />
          <div className="flex-1 min-w-0"><p className="font-black">{t.name}</p><p className="text-sm text-slate-500">{t.faixa} • {db.users.find((u) => u.id === t.professoraId)?.name || 'Sem professora'} • {db.students.filter((s) => s.turmaId === t.id).length} alunos</p></div>
          <div className="flex gap-1">
            <button className="px-3 py-2 rounded-xl bg-blue-100 font-bold text-xs" style={{ color: AZUL }} onClick={() => { setTurmaForm(t); go('turma-form'); }}>Editar</button>
            <button className="px-3 py-2 rounded-xl bg-red-100 font-bold text-xs text-red-700" onClick={() => { if (confirm(`Excluir a turma ${t.name}?`)) update((d) => { d.turmas = d.turmas.filter((x) => x.id !== t.id); return d; }); }}>Excluir</button>
          </div>
        </div></Card>
      ))}
      <Pager total={pg.total} p={pg.p} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  if (cur.s === 'dir-codigos' && user) {
    const pg = paginar(db.codigos, 4);
    return wrap('Gerar código', <>
      <Card>
        <p className="font-black text-sm mb-2" style={{ color: AZUL }}>O diretor gera o código e passa para a pessoa cadastrar.</p>
        <div className="grid grid-cols-3 gap-2">
          {(['professora', 'responsavel', 'diretor'] as Role[]).map((r) => (
            <Btn key={r} onClick={() => { const c = gerarCodigo(r); update((d) => { d.codigos.push({ code: c, role: r, criadoPor: user.name, usado: false }); return d; }); show(`Código gerado: ${c}`); }} color={r === 'diretor' ? 'vermelho' : 'azul'}>{ROLE_LABEL[r]}</Btn>
          ))}
        </div>
      </Card>
      {pg.items.map((c: Codigo) => (
        <Card key={c.code}><div className="flex items-center gap-3">
          <span className="text-2xl">🔑</span>
          <div className="flex-1"><p className="font-black">{c.code}</p><p className="text-sm text-slate-500">{ROLE_LABEL[c.role]} • {c.usado ? `Usado por ${c.usadoPor}` : 'Ainda não usado'}</p></div>
          <button className="px-3 py-2 rounded-xl bg-blue-100 font-bold text-xs" style={{ color: AZUL }} onClick={() => { navigator.clipboard?.writeText(c.code); show('Código copiado!'); }}>Copiar</button>
        </div></Card>
      ))}
      <Pager total={pg.total} p={pg.p} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  if (cur.s === 'dir-avisos' && user) {
    const pg = paginar(db.avisos, 4);
    return wrap('Avisos', <>
      <Btn onClick={() => { setAvisoForm({ para: 'todos' }); go('aviso-form'); }} color="verde">＋ Novo aviso</Btn>
      {pg.items.map((a) => (
        <Card key={a.id}><p className="font-black">{a.titulo}</p><p className="text-sm text-slate-600 mt-1">{a.texto}</p><p className="text-xs text-slate-400 mt-2">{a.data} • Para: {a.para === 'todos' ? 'Todos' : turmaName(a.para) || 'Aluno'}</p></Card>
      ))}
      <Pager total={pg.total} p={pg.p} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  // ---------- FORMULÁRIOS DO DIRETOR (cada um é uma tela nova) ----------
  if (cur.s === 'aluno-form' && user) {
    const save = () => {
      if (!alunoForm.name) { show('Digite o nome do aluno.'); return; }
      update((d) => {
        if (alunoForm.id) { const i = d.students.findIndex((x) => x.id === alunoForm.id); if (i >= 0) d.students[i] = { ...d.students[i], ...alunoForm } as Student; }
        else d.students.push({ id: uid(), name: alunoForm.name || '', age: alunoForm.age || 3, turmaId: alunoForm.turmaId || d.turmas[0]?.id || 't3', responsavelId: alunoForm.responsavelId || '', avatar: alunoForm.avatar || '🧒', cor: alunoForm.cor || '#0B3D91', alergias: alunoForm.alergias || '', autorizados: alunoForm.autorizados || [] });
        return d;
      });
      show('Aluno salvo!'); back();
    };
    return wrap(alunoForm.id ? 'Editar aluno' : 'Novo aluno', <>
      <Card><div className="space-y-3">
        <Field label="Nome do aluno" value={alunoForm.name || ''} onChange={(v) => setAlunoForm({ ...alunoForm, name: v })} />
        <Field label="Idade" value={String(alunoForm.age ?? '')} onChange={(v) => setAlunoForm({ ...alunoForm, age: Number(v) || 0 })} type="number" />
        <div><span className="text-sm font-bold" style={{ color: AZUL }}>Turma</span>
          <select value={alunoForm.turmaId || ''} onChange={(e) => setAlunoForm({ ...alunoForm, turmaId: e.target.value })} className="mt-1 w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-white">
            <option value="">Escolha a turma</option>
            {db.turmas.map((t) => <option key={t.id} value={t.id}>{t.name} — {t.faixa}</option>)}
          </select></div>
        <div><span className="text-sm font-bold" style={{ color: AZUL }}>Responsável</span>
          <select value={alunoForm.responsavelId || ''} onChange={(e) => setAlunoForm({ ...alunoForm, responsavelId: e.target.value })} className="mt-1 w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-white">
            <option value="">Escolha o responsável</option>
            {db.users.filter((u) => u.role === 'responsavel').map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select></div>
        <Field label="Alergias / cuidados" value={alunoForm.alergias || ''} onChange={(v) => setAlunoForm({ ...alunoForm, alergias: v })} placeholder="Ex.: Leite — sem lactose" />
        <Btn onClick={save} color="verde">💾 Salvar aluno</Btn>
      </div></Card>
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  if (cur.s === 'user-form' && user) {
    const role = userForm.role || 'professora';
    const save = () => {
      if (!userForm.name || !userForm.email) { show('Preencha nome e e-mail.'); return; }
      update((d) => {
        if (userForm.id) { const i = d.users.findIndex((x) => x.id === userForm.id); if (i >= 0) d.users[i] = { ...d.users[i], ...userForm } as User; }
        else d.users.push({ id: uid(), name: userForm.name || '', email: userForm.email || '', password: userForm.password || '123456', role, turmaId: userForm.turmaId, childId: userForm.childId, phone: userForm.phone || '' });
        return d;
      });
      show('Cadastro salvo!'); back();
    };
    return wrap(userForm.id ? `Editar ${ROLE_LABEL[role]}` : `Nova ${ROLE_LABEL[role]}`, <>
      <Card><div className="space-y-3">
        <Field label="Nome completo" value={userForm.name || ''} onChange={(v) => setUserForm({ ...userForm, name: v })} />
        <Field label="E-mail" value={userForm.email || ''} onChange={(v) => setUserForm({ ...userForm, email: v })} />
        <Field label="Telefone" value={userForm.phone || ''} onChange={(v) => setUserForm({ ...userForm, phone: v })} />
        {role === 'professora' && <div><span className="text-sm font-bold" style={{ color: AZUL }}>Turma dela</span>
          <select value={userForm.turmaId || ''} onChange={(e) => setUserForm({ ...userForm, turmaId: e.target.value })} className="mt-1 w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-white">
            <option value="">Escolha a turma</option>
            {db.turmas.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select></div>}
        {role === 'responsavel' && <div><span className="text-sm font-bold" style={{ color: AZUL }}>Filho(a)</span>
          <select value={userForm.childId || ''} onChange={(e) => setUserForm({ ...userForm, childId: e.target.value })} className="mt-1 w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-white">
            <option value="">Escolha o filho</option>
            {db.students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select></div>}
        <p className="text-xs text-slate-500">Senha inicial: 123456 (a pessoa troca depois, se quiser).</p>
        <Btn onClick={save} color="verde">💾 Salvar</Btn>
      </div></Card>
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  if (cur.s === 'turma-form' && user) {
    const save = () => {
      if (!turmaForm.name) { show('Digite o nome da turma.'); return; }
      update((d) => {
        if (turmaForm.id) { const i = d.turmas.findIndex((x) => x.id === turmaForm.id); if (i >= 0) d.turmas[i] = { ...d.turmas[i], ...turmaForm } as Turma; }
        else d.turmas.push({ id: uid(), name: turmaForm.name || '', faixa: turmaForm.faixa || '', professoraId: turmaForm.professoraId || '', cor: turmaForm.cor || '#0B3D91' });
        return d;
      });
      show('Turma salva!'); back();
    };
    return wrap(turmaForm.id ? 'Editar turma' : 'Nova turma', <>
      <Card><div className="space-y-3">
        <Field label="Nome da turma" value={turmaForm.name || ''} onChange={(v) => setTurmaForm({ ...turmaForm, name: v })} placeholder="Ex.: Maternal II" />
        <Field label="Faixa etária" value={turmaForm.faixa || ''} onChange={(v) => setTurmaForm({ ...turmaForm, faixa: v })} placeholder="Ex.: 3 anos" />
        <div><span className="text-sm font-bold" style={{ color: AZUL }}>Professora da turma</span>
          <select value={turmaForm.professoraId || ''} onChange={(e) => setTurmaForm({ ...turmaForm, professoraId: e.target.value })} className="mt-1 w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-white">
            <option value="">Escolha a professora</option>
            {db.users.filter((u) => u.role === 'professora').map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select></div>
        <Btn onClick={save} color="verde">💾 Salvar turma</Btn>
      </div></Card>
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  if (cur.s === 'aviso-form' && user) {
    const save = () => {
      if (!avisoForm.titulo || !avisoForm.texto) { show('Preencha título e texto do aviso.'); return; }
      update((d) => { d.avisos.unshift({ id: uid(), titulo: avisoForm.titulo || '', texto: avisoForm.texto || '', data: HOJE, para: avisoForm.para || 'todos' }); return d; });
      show('Aviso enviado!'); back();
    };
    return wrap('Novo aviso', <>
      <Card><div className="space-y-3">
        <Field label="Título" value={avisoForm.titulo || ''} onChange={(v) => setAvisoForm({ ...avisoForm, titulo: v })} placeholder="Ex.: Festa de fim de ano" />
        <div><span className="text-sm font-bold" style={{ color: AZUL }}>Texto do aviso</span>
          <textarea value={avisoForm.texto || ''} onChange={(e) => setAvisoForm({ ...avisoForm, texto: e.target.value })} rows={4} className="mt-1 w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-white" placeholder="Escreva o aviso..." /></div>
        <Btn onClick={save} color="verde">📢 Enviar aviso</Btn>
      </div></Card>
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  // ---------- PAINEL DA PROFESSORA ----------
  if (cur.s === 'prof' && user) {
    return wrap('Minha turma', <>
      <Card><div className="flex items-center gap-3">
        <span className="text-4xl">👩‍🏫</span>
        <div><p className="font-black text-lg" style={{ color: AZUL }}>{user.name}</p><p className="text-sm text-slate-500">Professora • {turmaName(user.turmaId)}</p></div>
      </div></Card>
      <MenuItem icon="🎙️" title="Registrar o dia" sub="Só fala — o app entende e preenche tudo" onClick={() => { setEntry({}); setFala(''); go('prof-registrar'); }} color={VERMELHO} />
      <MenuItem icon="🧒" title="Minha turma" sub={`${myTurmaStudents.length} alunos — só a sua turma`} onClick={() => go('prof-turma')} />
      <MenuItem icon="🔒" title="Retirada segura" sub="Registrar quem buscou a criança" onClick={() => go('retirada')} />
      <MenuItem icon="📢" title="Avisos da escola" sub="Ver os avisos da diretora" onClick={() => go('avisos-ver')} />
      <MenuItem icon="🕘" title="Histórico" sub="Tudo que foi registrado" onClick={() => go('historico')} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>);
  }

  if (cur.s === 'prof-turma' && user) {
    const pg = paginar(myTurmaStudents, 4);
    return wrap(turmaName(user.turmaId), <>
      {pg.items.map((a) => (
        <Card key={a.id}><div className="flex items-center gap-3">
          <span className="text-4xl">{a.avatar}</span>
          <div className="flex-1"><p className="font-black">{a.name}</p><p className="text-sm text-slate-500">{a.age} anos{a.alergias ? ` • ⚠️ ${a.alergias}` : ''}</p><p className="text-xs text-slate-400">Hoje: {entriesOf(a.id).length} registros</p></div>
          <button className="px-3 py-2 rounded-xl text-white font-bold text-xs" style={{ background: AZUL }} onClick={() => { setEntry({ studentId: a.id }); setFala(''); go('prof-registrar'); }}>Registrar</button>
        </div></Card>
      ))}
      {myTurmaStudents.length === 0 && <p className="text-center text-slate-500 font-bold">Nenhum aluno na sua turma ainda.</p>}
      <Pager total={pg.total} p={pg.p} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  // ---------- REGISTRAR O DIA POR VOZ (v1.2) — TELA 1: FALAR ----------
  if (cur.s === 'prof-registrar' && user) {
    const alunos = myTurmaStudents.length ? myTurmaStudents : db.students;
    const sel = studentById(entry.studentId);
    const pronto = !!entry.studentId && !!entry.texto;
    return wrap('Registrar o dia', <>
      <Card><div className="space-y-3">
        <p className="text-center font-black text-base" style={{ color: AZUL }}>🎙️ Fale tudo numa fala só</p>
        <p className="text-center text-sm text-slate-600">Nome, momento, resumo, humor, se dormiu e se comeu.<br />Ex.: <b>“Miguel, almoço, comeu tudo, dormiu uma hora, feliz, brincou de massinha”</b></p>
        <button onClick={startListen} className={`w-full py-5 rounded-2xl font-black text-white text-lg ${listening ? 'animate-pulse' : ''}`} style={{ background: listening ? VERMELHO : AZUL }}>{listening ? '🎙️ Ouvindo... fale agora' : '🎙️ Toque para falar'}</button>
        <div>
          <span className="text-sm font-bold" style={{ color: AZUL }}>Fale ou digite aqui (uma frase só)</span>
          <textarea value={fala} onChange={(e) => aplicarFala(e.target.value, alunos)} rows={2} className="mt-1 w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-white" placeholder="Ex.: Miguel, almoço, comeu tudo, dormiu uma hora, feliz, brincou de massinha" />
        </div>
        {fala.trim() !== '' && <div className="bg-blue-50 rounded-2xl p-3 text-sm space-y-1">
          <p className="font-black" style={{ color: AZUL }}>Entendi:</p>
          <p>🧒 Criança: <b>{sel ? sel.name : '— não reconheci o nome, toque abaixo'}</b></p>
          <p>🕘 Momento: <b>{entry.tipo || '—'}</b></p>
          <p>😊 Humor: <b>{entry.humor || '—'}</b></p>
          <p>🍽️ Comeu: <b>{entry.comeu || '—'}</b></p>
          <p>😴 Dormiu: <b>{entry.dormiu || '—'}</b></p>
        </div>}
        <div><span className="text-sm font-bold" style={{ color: AZUL }}>Se o nome não foi reconhecido, toque na criança:</span>
          <div className="flex flex-wrap gap-2 mt-2">
            {alunos.map((a) => (
              <button key={a.id} onClick={() => setEntry({ ...entry, studentId: a.id })} className={`px-3 py-2 rounded-full font-bold text-sm ${entry.studentId === a.id ? 'text-white' : 'bg-slate-100 text-slate-700'}`} style={entry.studentId === a.id ? { background: AZUL } : {}}>{a.avatar} {a.name.split(' ')[0]}</button>
            ))}
          </div></div>
        <Btn onClick={() => { if (!pronto) { show(entry.studentId ? 'Fale ou digite a frase do dia.' : 'Diga o nome da criança na frase ou toque nela abaixo.'); return; } go('prof-registrar-confirma'); }} color="verde">Conferir e salvar →</Btn>
      </div></Card>
      <p className="text-center text-xs text-slate-500">A professora só fala — não precisa digitar nada.</p>
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  // ---------- REGISTRAR O DIA POR VOZ (v1.2) — TELA 2: CONFERIR E SALVAR ----------
  if (cur.s === 'prof-registrar-confirma' && user) {
    const alunos = myTurmaStudents.length ? myTurmaStudents : db.students;
    return wrap('Conferir e salvar', <>
      <Card><div className="space-y-3">
        <p className="text-sm text-slate-600">Confira o que o app entendeu. Se algo estiver errado, é só corrigir aqui.</p>
        <div><span className="text-sm font-bold" style={{ color: AZUL }}>Criança</span>
          <select value={entry.studentId || ''} onChange={(e) => setEntry({ ...entry, studentId: e.target.value })} className="mt-1 w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 bg-white">
            {alunos.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select></div>
        <div className="grid grid-cols-2 gap-2">
          <div><span className="text-xs font-bold" style={{ color: AZUL }}>Momento</span>
            <select value={entry.tipo || 'Lanche'} onChange={(e) => setEntry({ ...entry, tipo: e.target.value })} className="mt-1 w-full px-2 py-2 rounded-xl border-2 border-slate-200 bg-white text-sm">{TIPOS_DIA.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><span className="text-xs font-bold" style={{ color: AZUL }}>Humor</span>
            <select value={entry.humor || '😊 Feliz'} onChange={(e) => setEntry({ ...entry, humor: e.target.value })} className="mt-1 w-full px-2 py-2 rounded-xl border-2 border-slate-200 bg-white text-sm">{HUMORES.map((h) => <option key={h}>{h}</option>)}</select></div>
          <div><span className="text-xs font-bold" style={{ color: AZUL }}>Comeu</span>
            <select value={entry.comeu || '—'} onChange={(e) => setEntry({ ...entry, comeu: e.target.value })} className="mt-1 w-full px-2 py-2 rounded-xl border-2 border-slate-200 bg-white text-sm">{['Tudo', 'Quase tudo', 'Pouco', 'Nada', '—'].map((h) => <option key={h}>{h}</option>)}</select></div>
          <div><span className="text-xs font-bold" style={{ color: AZUL }}>Dormiu</span>
            <select value={entry.dormiu || '—'} onChange={(e) => setEntry({ ...entry, dormiu: e.target.value })} className="mt-1 w-full px-2 py-2 rounded-xl border-2 border-slate-200 bg-white text-sm">{['—', '15 min', '30 min', '45 min', '1h', '1h30', '2h'].map((h) => <option key={h}>{h}</option>)}</select></div>
        </div>
        <div><span className="text-sm font-bold" style={{ color: AZUL }}>Resumo para os pais</span>
          <textarea value={entry.texto || ''} onChange={(e) => setEntry({ ...entry, texto: e.target.value })} rows={2} className="mt-1 w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-white" /></div>
        <div>
          <label className="block w-full text-center py-2.5 rounded-2xl border-2 border-dashed border-slate-300 font-bold text-slate-500 cursor-pointer">📷 Tirar foto (opcional)
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
          </label>
          {entry.foto && <img src={entry.foto} alt="Foto do momento" className="mt-2 rounded-2xl w-full max-h-32 object-cover" />}</div>
        <Btn onClick={saveEntry} color="verde">✅ SALVAR e avisar os pais</Btn>
      </div></Card>
      <Btn onClick={back} color="cinza">← Voltar para corrigir a fala</Btn>
    </>, true);
  }

  // ---------- RETIRADA SEGURA (professora e diretora) ----------
  if (cur.s === 'retirada' && user) {
    const alunos = user.role === 'professora' ? myTurmaStudents : db.students;
    const sel = studentById(ret.studentId);
    const pg = paginar(db.retiradas.filter((r) => r.data === HOJE), 3);
    return wrap('Retirada segura', <>
      <Card><div className="space-y-3">
        <div><span className="text-sm font-bold" style={{ color: AZUL }}>Quem vai sair?</span>
          <select value={ret.studentId} onChange={(e) => setRet({ ...ret, studentId: e.target.value })} className="mt-1 w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-white">
            <option value="">Escolha a criança</option>
            {alunos.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select></div>
        {sel && <div><span className="text-sm font-bold" style={{ color: AZUL }}>Quem buscou? (só pessoas autorizadas)</span>
          <div className="space-y-2 mt-2">
            {sel.autorizados.map((p) => (
              <button key={p.codigo} onClick={() => setRet({ ...ret, por: `${p.nome} (${p.relacao})` })} className={`w-full text-left px-4 py-3 rounded-2xl font-bold text-sm ${ret.por.startsWith(p.nome) ? 'text-white' : 'bg-slate-100'}`} style={ret.por.startsWith(p.nome) ? { background: AZUL } : {}}>{p.nome} — {p.relacao} • código {p.codigo}</button>
            ))}
          </div></div>}
        <Btn onClick={() => {
          if (!ret.studentId || !ret.por) { show('Escolha a criança e quem buscou.'); return; }
          const now = new Date();
          const hora = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          update((d) => { d.retiradas.unshift({ id: uid(), studentId: ret.studentId, por: ret.por, hora, data: HOJE }); const st = d.students.find((x) => x.id === ret.studentId); d.avisos.unshift({ id: uid(), titulo: `✅ ${st?.name} foi retirado(a)`, texto: `${ret.por} buscou às ${hora}.`, data: HOJE, para: ret.studentId }); return d; });
          show('Retirada registrada! O responsável foi avisado.');
          setRet({ studentId: '', por: '' }); back();
        }} color="verde">✅ Confirmar retirada</Btn>
      </div></Card>
      <p className="font-black text-sm" style={{ color: AZUL }}>Retiradas de hoje</p>
      {pg.items.map((r) => (
        <Card key={r.id}><p className="font-bold text-sm">{studentById(r.studentId)?.name} — {r.por}</p><p className="text-xs text-slate-500">às {r.hora}</p></Card>
      ))}
      <Pager total={pg.total} p={pg.p} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  // ---------- PAINEL DO RESPONSÁVEL ----------
  if (cur.s === 'pai' && user) {
    const c = myChild;
    return wrap('Meu filho', <>
      {c ? <>
        <Card><div className="flex items-center gap-3">
          <span className="text-5xl">{c.avatar}</span>
          <div><p className="font-black text-xl" style={{ color: AZUL }}>{c.name}</p><p className="text-sm text-slate-500">{c.age} anos • {turmaName(c.turmaId)}{c.alergias ? ` • ⚠️ ${c.alergias}` : ''}</p><p className="text-xs text-green-700 font-bold">🔒 Só você vê o seu filho</p></div>
        </div></Card>
        <MenuItem icon="📸" title="O dia ao vivo" sub={`${entriesOf(c.id).length} momentos hoje — foto, voz e humor`} onClick={() => go('pai-dia')} color={VERMELHO} />
        <MenuItem icon="🌱" title="Desenvolvimento (BNCC)" sub="Marcos do seu filho por idade" onClick={() => go('pai-dev')} />
        <MenuItem icon="🔒" title="Retirada segura" sub="Quem pode buscar e quem já buscou" onClick={() => go('pai-retirada')} />
        <MenuItem icon="📢" title="Avisos da escola" sub="Festas, feriados e recados" onClick={() => go('avisos-ver')} />
        <MenuItem icon="🕘" title="Histórico" sub="Os dias anteriores do seu filho" onClick={() => go('historico')} />
        <Btn onClick={back} color="cinza">← Voltar</Btn>
      </> : <Card><p className="font-bold text-center">Seu filho ainda não foi ligado ao seu cadastro. Fale com a diretora.</p></Card>}
    </>);
  }

  if (cur.s === 'pai-dia' && user) {
    const c = myChild;
    const list = c ? entriesOf(c.id) : [];
    const pg = paginar(list, 3);
    return wrap(`Hoje — ${c?.name.split(' ')[0] || ''}`, <>
      {list.length === 0 && <Card><p className="text-center font-bold text-slate-500">Ainda não há registro hoje. A professora registra ao longo do dia.</p></Card>}
      {pg.items.map((e) => (
        <Card key={e.id}>
          <div className="flex items-center justify-between"><span className="font-black px-3 py-1 rounded-full text-white text-xs" style={{ background: AZUL }}>{e.tipo}</span><span className="text-sm font-bold text-slate-500">{e.hora}</span></div>
          {e.foto && <img src={e.foto} alt={e.tipo} className="mt-3 rounded-2xl w-full max-h-40 object-cover" />}
          <p className="mt-3 text-slate-700">{e.texto}</p>
          <p className="text-sm mt-2">Humor: <b>{e.humor}</b>{e.comeu !== '—' ? ` • Comeu: ${e.comeu}` : ''}{e.dormiu !== '—' ? ` • Dormiu: ${e.dormiu}` : ''}</p>
        </Card>
      ))}
      <Pager total={pg.total} p={pg.p} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  if (cur.s === 'pai-dev' && user) {
    const c = myChild;
    const list = c ? db.marcos.filter((m) => m.studentId === c.id) : [];
    const pg = paginar(list, 3);
    return wrap('Desenvolvimento — BNCC', <>
      {user.role === 'diretor' || user.role === 'professora' ? null : null}
      <p className="text-center text-sm text-slate-500">O que {c?.name.split(' ')[0]} já aprendeu — seguindo a BNCC.</p>
      {pg.items.map((m) => (
        <Card key={m.id}><p className="font-black" style={{ color: AZUL }}>{m.titulo}</p><p className="text-xs font-bold text-slate-500">{m.campo} • {m.data}</p><p className="text-sm text-slate-600 mt-1">{m.texto}</p></Card>
      ))}
      {list.length === 0 && <p className="text-center text-slate-500 font-bold">Nenhum marco registrado ainda.</p>}
      <Pager total={pg.total} p={pg.p} />
      {(user.role === 'professora' || user.role === 'diretor') && <Btn onClick={() => { setMarcoForm({ studentId: c?.id }); go('marco-form'); }} color="verde">＋ Registrar marco</Btn>}
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  if (cur.s === 'marco-form' && user) {
    return wrap('Registrar marco (BNCC)', <>
      <Card><div className="space-y-3">
        <div><span className="text-sm font-bold" style={{ color: AZUL }}>Criança</span>
          <select value={marcoForm.studentId || ''} onChange={(e) => setMarcoForm({ ...marcoForm, studentId: e.target.value })} className="mt-1 w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-white">
            <option value="">Escolha</option>
            {db.students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select></div>
        <Field label="O que ele(a) aprendeu?" value={marcoForm.titulo || ''} onChange={(v) => setMarcoForm({ ...marcoForm, titulo: v })} placeholder="Ex.: Contou até 10" />
        <Field label="Campo da BNCC" value={marcoForm.campo || ''} onChange={(v) => setMarcoForm({ ...marcoForm, campo: v })} placeholder="Ex.: Linguagem, Matemática, Convívio social" />
        <div><span className="text-sm font-bold" style={{ color: AZUL }}>Detalhe</span>
          <textarea value={marcoForm.texto || ''} onChange={(e) => setMarcoForm({ ...marcoForm, texto: e.target.value })} rows={3} className="mt-1 w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-white" placeholder="Conte como foi..." /></div>
        <Btn onClick={() => {
          if (!marcoForm.studentId || !marcoForm.titulo) { show('Escolha a criança e o marco.'); return; }
          update((d) => { d.marcos.unshift({ id: uid(), studentId: marcoForm.studentId || '', titulo: marcoForm.titulo || '', campo: marcoForm.campo || 'BNCC', data: HOJE, texto: marcoForm.texto || '' }); return d; });
          show('Marco registrado!'); setMarcoForm({}); back();
        }} color="verde">💾 Salvar marco</Btn>
      </div></Card>
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  if (cur.s === 'pai-retirada' && user) {
    const c = myChild;
    const list = c ? db.retiradas.filter((r) => r.studentId === c.id) : [];
    const pg = paginar(list, 3);
    return wrap('Retirada segura', <>
      <Card>
        <p className="font-black text-sm mb-2" style={{ color: AZUL }}>Quem pode buscar {c?.name.split(' ')[0]}:</p>
        {c?.autorizados.map((p) => (
          <p key={p.codigo} className="text-sm py-1">✅ <b>{p.nome}</b> — {p.relacao} • código <b>{p.codigo}</b></p>
        ))}
        <p className="text-xs text-slate-500 mt-2">Só quem está aqui pode buscar. Para mudar, fale com a diretora.</p>
      </Card>
      <p className="font-black text-sm" style={{ color: AZUL }}>Quem já buscou</p>
      {pg.items.map((r) => <Card key={r.id}><p className="font-bold text-sm">{r.por}</p><p className="text-xs text-slate-500">{r.data} às {r.hora}</p></Card>)}
      {list.length === 0 && <p className="text-center text-slate-500 font-bold">Nenhuma retirada registrada ainda.</p>}
      <Pager total={pg.total} p={pg.p} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  // ---------- AVISOS (ver) ----------
  if (cur.s === 'avisos-ver' && user) {
    const list = db.avisos.filter((a) => a.para === 'todos' || (user.role === 'professora' && a.para === user.turmaId) || (user.role === 'responsavel' && a.para === user.childId));
    const pg = paginar(list, 4);
    return wrap('Avisos da escola', <>
      {pg.items.map((a) => (
        <Card key={a.id}><p className="font-black" style={{ color: AZUL }}>{a.titulo}</p><p className="text-sm text-slate-600 mt-1">{a.texto}</p><p className="text-xs text-slate-400 mt-2">{a.data}</p></Card>
      ))}
      {list.length === 0 && <p className="text-center text-slate-500 font-bold">Nenhum aviso por enquanto.</p>}
      <Pager total={pg.total} p={pg.p} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  // ---------- HISTÓRICO ----------
  if (cur.s === 'historico' && user) {
    const list = user.role === 'responsavel' && myChild ? db.entries.filter((e) => e.studentId === myChild!.id) : user.role === 'professora' ? db.entries.filter((e) => myTurmaStudents.some((s) => s.id === e.studentId)) : db.entries;
    const pg = paginar(list, 4);
    return wrap('Histórico', <>
      {pg.items.map((e) => (
        <Card key={e.id}><div className="flex items-center justify-between"><span className="font-black text-sm">{studentById(e.studentId)?.name} • {e.tipo}</span><span className="text-xs text-slate-500">{e.data} {e.hora}</span></div><p className="text-sm text-slate-600 mt-1">{e.texto}</p></Card>
      ))}
      {list.length === 0 && <p className="text-center text-slate-500 font-bold">Nada registrado ainda.</p>}
      <Pager total={pg.total} p={pg.p} />
      <Btn onClick={back} color="cinza">← Voltar</Btn>
    </>, true);
  }

  return wrap('Meu Dia na Cecri', <>
    <Card><p className="text-center font-bold">Tela não encontrada. Toque em Voltar.</p></Card>
    <Btn onClick={back} color="cinza">← Voltar</Btn>
  </>, true);
}
