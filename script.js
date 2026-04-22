class CalculadoraCalificaciones {
  constructor() {
    this.storageKey = 'calculadora-calificaciones-v1';
    this.estudiantes = [];
    this.porcentajes = { corte1: 30, corte2: 30, corte3: 40 };
    this.editarId = null;

    this.cacheElements();
    this.bindEvents();
    this.cargarDatos();
    this.renderizar();
  }

  cacheElements() {
    this.navButtons = document.querySelectorAll('.nav-btn');
    this.secciones = document.querySelectorAll('.section');
    this.btnAgregar = document.getElementById('btnAgregar');
    this.modal = document.getElementById('modal');
    this.btnCerrarModal = document.getElementById('btnCerrarModal');
    this.btnCancelar = document.getElementById('btnCancelar');
    this.formEstudiante = document.getElementById('formEstudiante');
    this.formPorcentajes = document.getElementById('formPorcentajes');
    this.listaEstudiantes = document.getElementById('listaEstudiantes');
    this.totalEstudiantes = document.getElementById('totalEstudiantes');
    this.porcentajesActuales = document.getElementById('porcentajesActuales');
    this.inputCsv = document.getElementById('inputCsv');
    this.btnExportar = document.getElementById('btnExportar');
    this.btnLimpiar = document.getElementById('btnLimpiar');
    this.mensajePorcentaje = document.getElementById('mensajePorcentaje');
    this.mensajeEstudiante = document.getElementById('mensajeEstudiante');
    this.toast = document.getElementById('toast');

    this.inputs = {
      nombre: document.getElementById('nombre'),
      codigo: document.getElementById('codigo'),
      corte1: document.getElementById('corte1'),
      corte2: document.getElementById('corte2'),
      corte3: document.getElementById('corte3'),
      porcCorte1: document.getElementById('porcCorte1'),
      porcCorte2: document.getElementById('porcCorte2'),
      porcCorte3: document.getElementById('porcCorte3'),
    };
  }

  bindEvents() {
    this.navButtons.forEach(button => button.addEventListener('click', () => this.cambiarSeccion(button.dataset.section)));
    this.btnAgregar.addEventListener('click', () => this.abrirModal());
    this.btnCerrarModal.addEventListener('click', () => this.cerrarModal());
    this.btnCancelar.addEventListener('click', () => this.cerrarModal());
    this.formEstudiante.addEventListener('submit', (event) => this.guardarEstudiante(event));
    this.formPorcentajes.addEventListener('submit', (event) => this.guardarPorcentajes(event));
    this.inputCsv.addEventListener('change', (event) => this.importarCSV(event));
    this.btnExportar.addEventListener('click', () => this.exportarCSV());
    this.btnLimpiar.addEventListener('click', () => this.confirmarLimpiar());
  }

  cambiarSeccion(seccionId) {
    this.secciones.forEach(sec => sec.classList.remove('active'));
    document.getElementById(seccionId).classList.add('active');
    this.navButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.section === seccionId));
  }

  cargarDatos() {
    const json = localStorage.getItem(this.storageKey);
    if (!json) return;

    try {
      const data = JSON.parse(json);
      if (Array.isArray(data.estudiantes)) {
        this.estudiantes = data.estudiantes;
      }
      if (data.porcentajes) {
        this.porcentajes = { ...this.porcentajes, ...data.porcentajes };
        this.inputs.porcCorte1.value = this.porcentajes.corte1;
        this.inputs.porcCorte2.value = this.porcentajes.corte2;
        this.inputs.porcCorte3.value = this.porcentajes.corte3;
      }
    } catch (error) {
      console.warn('No se pudieron cargar los datos desde LocalStorage:', error);
    }
  }

  guardarDatos() {
    const payload = {
      estudiantes: this.estudiantes,
      porcentajes: this.porcentajes,
    };
    localStorage.setItem(this.storageKey, JSON.stringify(payload));
  }

  abrirModal(estudiante = null) {
    this.editarId = estudiante ? estudiante.id : null;
    this.modal.classList.remove('hidden');
    this.modal.scrollTop = 0;
    this.mensajeEstudiante.textContent = '';

    if (estudiante) {
      document.getElementById('modalTitle').textContent = 'Editar estudiante';
      this.inputs.nombre.value = estudiante.nombre;
      this.inputs.codigo.value = estudiante.codigo;
      this.inputs.corte1.value = estudiante.corte1 ?? '';
      this.inputs.corte2.value = estudiante.corte2 ?? '';
      this.inputs.corte3.value = estudiante.corte3 ?? '';
    } else {
      document.getElementById('modalTitle').textContent = 'Nuevo estudiante';
      this.formEstudiante.reset();
    }
  }

  cerrarModal() {
    this.modal.classList.add('hidden');
    this.editarId = null;
    this.formEstudiante.reset();
  }

  validarNota(nota) {
    if (nota === '' || nota === null || nota === undefined) return null;
    const valor = parseFloat(String(nota).replace(',', '.'));
    if (Number.isNaN(valor)) return null;
    const redondeada = Math.round(valor * 100) / 100;
    return Math.min(5, Math.max(0, redondeada));
  }

  validarEstudiante(nombre, codigo) {
    if (!nombre.trim() || nombre.trim().length < 2) {
      return 'El nombre debe tener al menos 2 caracteres.';
    }
    if (!codigo.trim() || codigo.trim().length < 3) {
      return 'El código debe tener al menos 3 caracteres.';
    }
    const codigoExistente = this.estudiantes.find(est => est.codigo.toLowerCase() === codigo.trim().toLowerCase() && est.id !== this.editarId);
    if (codigoExistente) {
      return 'El código ya está registrado en otro estudiante.';
    }
    return null;
  }

  guardarEstudiante(event) {
    event.preventDefault();
    const nombre = this.inputs.nombre.value;
    const codigo = this.inputs.codigo.value;
    const corte1 = this.validarNota(this.inputs.corte1.value);
    const corte2 = this.validarNota(this.inputs.corte2.value);
    const corte3 = this.validarNota(this.inputs.corte3.value);

    const error = this.validarEstudiante(nombre, codigo);
    if (error) {
      this.mensajeEstudiante.textContent = error;
      return;
    }

    const nuevoEstudiante = {
      id: this.editarId || crypto.randomUUID(),
      nombre: nombre.trim(),
      codigo: codigo.trim(),
      corte1,
      corte2,
      corte3,
    };

    if (this.editarId) {
      this.estudiantes = this.estudiantes.map(est => est.id === this.editarId ? nuevoEstudiante : est);
      this.mostrarToast('Estudiante actualizado correctamente.');
    } else {
      this.estudiantes.push(nuevoEstudiante);
      this.mostrarToast('Estudiante agregado correctamente.');
    }

    this.guardarDatos();
    this.cerrarModal();
    this.renderizar();
  }

  validarPorcentajes() {
    const corte1 = Number(this.inputs.porcCorte1.value);
    const corte2 = Number(this.inputs.porcCorte2.value);
    const corte3 = Number(this.inputs.porcCorte3.value);
    if ([corte1, corte2, corte3].some(value => Number.isNaN(value) || value < 0 || value > 100)) {
      return 'Los porcentajes deben ser números entre 0 y 100.';
    }
    if (corte1 + corte2 + corte3 !== 100) {
      return 'La suma de los porcentajes debe ser exactamente 100%.';
    }
    return null;
  }

  guardarPorcentajes(event) {
    event.preventDefault();
    const error = this.validarPorcentajes();
    if (error) {
      this.mensajePorcentaje.textContent = error;
      return;
    }
    this.mensajePorcentaje.textContent = '';
    this.porcentajes = {
      corte1: Number(this.inputs.porcCorte1.value),
      corte2: Number(this.inputs.porcCorte2.value),
      corte3: Number(this.inputs.porcCorte3.value),
    };
    this.guardarDatos();
    this.renderizar();
    this.mostrarToast('Porcentajes guardados correctamente.');
  }

  calcularDefinitiva(estudiante) {
    const cortes = [
      { nota: estudiante.corte1, peso: this.porcentajes.corte1 },
      { nota: estudiante.corte2, peso: this.porcentajes.corte2 },
      { nota: estudiante.corte3, peso: this.porcentajes.corte3 },
    ];
    let total = 0;
    let acumulado = 0;
    let porcentajeUsado = 0;

    cortes.forEach(({ nota, peso }) => {
      if (nota !== null && nota !== undefined) {
        total += nota * peso;
        porcentajeUsado += peso;
      }
    });

    if (porcentajeUsado === 0) {
      return { definitiva: null, acumulado: 0, usado: 0 };
    }

    acumulado = total / 100;
    return { definitiva: parseFloat(acumulado.toFixed(2)), acumulado, usado: porcentajeUsado };
  }

  calcularNotaNecesaria(estudiante, objetivo) {
    const { definitiva, acumulado, usado } = this.calcularDefinitiva(estudiante);
    if (definitiva === null) {
      return { requerido: null, inalcanzable: false };
    }
    const restante = 100 - usado;
    if (restante <= 0) {
      return { requerido: null, inalcanzable: acumulado < objetivo };
    }

    const restanteValor = objetivo - acumulado;
    const requerido = Math.round((restanteValor * 100 / restante) * 100) / 100;
    if (requerido > 5) {
      return { requerido: null, inalcanzable: true };
    }
    return { requerido: Math.max(0, requerido), inalcanzable: requerido > 5 };
  }

  eliminarEstudiante(id) {
    if (!confirm('¿Eliminar este estudiante? Esta acción no se puede deshacer.')) {
      return;
    }
    this.estudiantes = this.estudiantes.filter(est => est.id !== id);
    this.guardarDatos();
    this.renderizar();
    this.mostrarToast('Estudiante eliminado.');
  }

  renderizar() {
    this.totalEstudiantes.textContent = `${this.estudiantes.length} estudiante${this.estudiantes.length === 1 ? '' : 's'}`;
    this.porcentajesActuales.textContent = `Porcentajes: ${this.porcentajes.corte1}%, ${this.porcentajes.corte2}%, ${this.porcentajes.corte3}%`;
    this.listaEstudiantes.innerHTML = '';

    if (this.estudiantes.length === 0) {
      this.listaEstudiantes.innerHTML = '<p class="panel">No hay estudiantes registrados. Agrega uno nuevo para comenzar.</p>';
      return;
    }

    this.estudiantes.forEach(est => {
      const { definitiva, usado } = this.calcularDefinitiva(est);
      const notaNecesaria296 = this.calcularNotaNecesaria(est, 2.96);
      const notaNecesaria5 = this.calcularNotaNecesaria(est, 5.0);
      const card = document.createElement('article');
      card.className = 'card';
      card.innerHTML = `
        <h3>${est.nombre}</h3>
        <p><strong>Código:</strong> ${est.codigo}</p>
        <p class="nota"><strong>Definitiva:</strong> ${definitiva !== null ? definitiva.toFixed(2) : 'Sin datos'}</p>
        <div class="metas">
          <p><strong>Corte 1:</strong> ${est.corte1 !== null && est.corte1 !== undefined ? est.corte1.toFixed(2) : '-'}</p>
          <p><strong>Corte 2:</strong> ${est.corte2 !== null && est.corte2 !== undefined ? est.corte2.toFixed(2) : '-'}</p>
          <p><strong>Corte 3:</strong> ${est.corte3 !== null && est.corte3 !== undefined ? est.corte3.toFixed(2) : '-'}</p>
          <p><strong>Porcentaje usado:</strong> ${usado}%</p>
          <p><strong>Necesario 2.96:</strong> ${notaNecesaria296.inalcanzable ? 'Inalcanzable' : notaNecesaria296.requerido !== null ? notaNecesaria296.requerido.toFixed(2) : '-'}</p>
          <p><strong>Necesario 5.0:</strong> ${notaNecesaria5.inalcanzable ? 'Inalcanzable' : notaNecesaria5.requerido !== null ? notaNecesaria5.requerido.toFixed(2) : '-'}</p>
        </div>
        <div class="acciones">
          <button class="btn secondary small" data-action="editar" data-id="${est.id}">Editar</button>
          <button class="btn danger small" data-action="eliminar" data-id="${est.id}">Eliminar</button>
        </div>
      `;

      card.querySelector('[data-action="editar"]').addEventListener('click', () => this.abrirModal(est));
      card.querySelector('[data-action="eliminar"]').addEventListener('click', () => this.eliminarEstudiante(est.id));
      this.listaEstudiantes.appendChild(card);
    });
  }

  importarCSV(event) {
    const archivo = event.target.files[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = (e) => {
      try {
        this.procesarCSV(e.target.result);
        this.mostrarToast('CSV importado correctamente.');
      } catch (error) {
        this.mostrarToast('Error al importar CSV: ' + error.message);
      }
      this.inputCsv.value = '';
    };
    lector.readAsText(archivo, 'UTF-8');
  }

  procesarCSV(texto) {
    const lineas = texto.split(/\r?\n/).filter(linea => linea.trim());
    if (lineas.length === 0) {
      throw new Error('El archivo está vacío.');
    }

    const encabezados = lineas[0].split(',').map(c => c.trim().toLowerCase());
    const esperados = ['nombre', 'codigo', 'corte1', 'corte2', 'corte3'];
    if (encabezados.length !== esperados.length || !esperados.every((campo, i) => encabezados[i] === campo)) {
      throw new Error('Encabezado CSV inválido. Debe ser: nombre,codigo,corte1,corte2,corte3');
    }

    lineas.slice(1).forEach((linea, index) => {
      const columnas = linea.split(',').map(valor => valor.trim());
      if (columnas.length !== 5) {
        return;
      }
      const [nombre, codigo, corte1, corte2, corte3] = columnas;
      const nota1 = this.validarNota(corte1);
      const nota2 = this.validarNota(corte2);
      const nota3 = this.validarNota(corte3);
      const nuevoEst = {
        id: crypto.randomUUID(),
        nombre: nombre || 'Sin nombre',
        codigo: codigo || `estudiante-${Date.now()}-${index}`,
        corte1: nota1,
        corte2: nota2,
        corte3: nota3,
      };
      const existe = this.estudiantes.some(est => est.codigo.toLowerCase() === nuevoEst.codigo.toLowerCase());
      if (!existe) {
        this.estudiantes.push(nuevoEst);
      }
    });

    this.guardarDatos();
    this.renderizar();
  }

  exportarCSV() {
    const filas = [
      'nombre,codigo,corte1,corte2,corte3',
      ...this.estudiantes.map(est => [
        est.nombre,
        est.codigo,
        est.corte1 !== null && est.corte1 !== undefined ? est.corte1.toFixed(2) : '',
        est.corte2 !== null && est.corte2 !== undefined ? est.corte2.toFixed(2) : '',
        est.corte3 !== null && est.corte3 !== undefined ? est.corte3.toFixed(2) : '',
      ].join(',')),
    ];

    const blob = new Blob([filas.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = 'estudiantes_calificaciones.csv';
    enlace.click();
    URL.revokeObjectURL(url);
  }

  confirmarLimpiar() {
    if (!confirm('¿Deseas vaciar todos los estudiantes y restaurar la configuración?')) {
      return;
    }
    this.estudiantes = [];
    this.porcentajes = { corte1: 30, corte2: 30, corte3: 40 };
    this.inputs.porcCorte1.value = 30;
    this.inputs.porcCorte2.value = 30;
    this.inputs.porcCorte3.value = 40;
    this.guardarDatos();
    this.renderizar();
    this.mostrarToast('Datos limpiados y configuración restablecida.');
  }

  mostrarToast(mensaje) {
    this.toast.textContent = mensaje;
    this.toast.classList.add('show');
    clearTimeout(this.toast._timeout);
    this.toast._timeout = setTimeout(() => this.toast.classList.remove('show'), 3200);
  }
}

window.addEventListener('DOMContentLoaded', () => new CalculadoraCalificaciones());
