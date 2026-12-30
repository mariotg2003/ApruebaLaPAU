import { App } from '@capacitor/app';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { isTauri } from '@tauri-apps/api/core';
import REAL_EXAMS from './data/real-exams/exams.json';
import REAL_EXAM_FORMATS from './data/real-exams/formats.json';
import { LIBRARY_KEY, deleteExamData, emptyManualDrafts, isEmptyManualDraft, mergeDetectedExercises, reviewErrors, toPracticeExercise } from './exams/library.js';
import { libraryView } from './exams/library-view.js';
import './styles.css';

// Educational topic data, migrated intact from fuente-v0.9/app.js.
const TOPICS=[
{id:'funciones',num:'01',title:'Funciones',desc:'Dominio, recorrido, composición e inversa.',idea:'Antes de operar, pregunta siempre dónde existe la función.',formulas:['Dom(f) = {x ∈ ℝ | f(x) existe}','(g∘f)(x) = g(f(x))','f⁻¹(y)=x  ⇔  f(x)=y'],method:['Busca denominadores, raíces pares y logaritmos.','Impone denominador ≠ 0, radicando ≥ 0 y argumento del logaritmo > 0.','Resuelve las desigualdades y escribe el dominio con intervalos.','Para la inversa, despeja x en función de y y cambia las variables.'],errors:['Olvidar excluir el cero del denominador.','Poner ≥ en un logaritmo: debe ser estrictamente mayor que 0.','Confundir dominio y recorrido de la inversa.'],example:'f(x)=√(x−2)/(x−5): x−2≥0 y x−5≠0 ⇒ Dom(f)=[2,5)∪(5,∞).'},
{id:'limites',num:'02',title:'Límites y continuidad',desc:'Indeterminaciones, asíntotas y parámetros.',idea:'Sustituir primero no es el final: sirve para descubrir qué indeterminación tienes.',formulas:['0/0 → factorizar o racionalizar','∞/∞ → comparar grados','Continuidad en a: f(a)=lim x→a⁻ f(x)=lim x→a⁺ f(x)'],method:['Sustituye el valor y nombra la indeterminación.','Elige la técnica: factorizar, conjugado, grados o infinitos equivalentes.','Para continuidad, iguala valor y límites laterales.','Para asíntotas, estudia límites en puntos excluidos y en ±∞.'],errors:['Cancelar un factor sin factorizar antes.','Dar una asíntota sin comprobar el límite.','Igualar solo un límite lateral en funciones a trozos.'],example:'lim x→2 (x²−4)/(x−2)=lim x→2 (x+2)=4.'},
{id:'derivadas',num:'03',title:'Derivadas',desc:'Reglas de derivación y recta tangente.',idea:'Reconoce la estructura antes de derivar: producto, cociente o cadena.',formulas:['(u·v)′=u′v+uv′','(u/v)′=(u′v−uv′)/v²','[g(f(x))]′=g′(f(x))·f′(x)','Tangente: y−f(a)=f′(a)(x−a)'],method:['Subraya la operación principal.','Deriva por capas, de fuera hacia dentro.','No olvides multiplicar por la derivada interna.','Simplifica al final y revisa signos.'],errors:['Olvidar la derivada interna en la regla de la cadena.','Cambiar el orden del numerador en el cociente.','Usar f(a) como pendiente en la tangente.'],example:'f(x)=ln(x²+1) ⇒ f′(x)=2x/(x²+1).'},
{id:'aplicaciones',num:'04',title:'Aplicaciones de la derivada',desc:'Monotonía, extremos, curvatura y optimización.',idea:'La primera derivada manda en crecer/decrecer; la segunda, en la curvatura.',formulas:['f′>0 ⇒ f crece','f′<0 ⇒ f decrece','f′′>0 ⇒ convexa (∪)','f′′<0 ⇒ cóncava (∩)'],method:['Calcula la derivada y factoriza.','Encuentra puntos críticos dentro del dominio.','Haz la tabla de signos.','Calcula coordenadas completas de extremos e inflexiones.','En optimización: variable, restricción, función objetivo y comprobación.'],errors:['Dar solo x=2 en vez del punto (2,f(2)).','No comprobar que el punto crítico pertenece al dominio.','Optimizar sin usar la restricción del enunciado.'],example:'f(x)=x³−3x: máximo relativo (−1,2), mínimo relativo (1,−2).'},
{id:'integrales',num:'05',title:'Integrales',desc:'Inmediatas, sustitución y por partes.',idea:'Busca dentro de la integral una función y, cerca, su derivada.',formulas:['∫xⁿdx=xⁿ⁺¹/(n+1)+C','∫f′/f dx=ln|f|+C','∫f′·eᶠdx=eᶠ+C','∫u dv=uv−∫v du'],method:['Simplifica, separa sumas y saca constantes.','Busca una función compuesta acompañada por su derivada: inmediata compuesta.','Si la derivada interna aparece casi, ajusta solo constantes o haz cambio t=f(x).','Si es producto de familias distintas y ninguna deriva a la otra, usa por partes con ALPES.','Si es cociente de polinomios o potencia trigonométrica, usa su técnica especial.','Deriva el resultado para comprobar y añade +C si es indefinida.'],errors:['Olvidar +C en integrales indefinidas.','Perder el signo al integrar seno o seno compuesto.','Inventar una x para completar la derivada interna: solo se ajustan constantes.','Usar por partes cuando ya había una derivada acompañando a su función.','En cambio de variable definida, olvidar cambiar los límites o volver a x.','Elegir u en por partes de forma que la integral nueva sea peor.'],example:'∫2x/(x²+1)dx=ln(x²+1)+C.'},
{id:'areas',num:'06',title:'Áreas',desc:'Área bajo una curva y entre dos funciones.',idea:'El área siempre es positiva: integra la diferencia y usa valor absoluto cuando haga falta.',formulas:['A=∫ₐᵇ |f(x)|dx','A=∫ₐᵇ |f(x)−g(x)|dx','Barrow: ∫ₐᵇ f=F(b)−F(a)'],method:['Dibuja o interpreta qué función va encima.','Calcula puntos de corte igualando funciones.','Divide en intervalos si cambia quién va encima.','Integra, sustituye límites y expresa en u².'],errors:['Integrar f−g sin comprobar cuál va encima.','Olvidar un punto de corte dentro del intervalo.','Dar un área negativa.'],example:'Entre y=x e y=x², de 0 a 1: A=∫₀¹(x−x²)dx=1/6 u².'}
];
// Exercise prompts and solutions; IDs and topic links are preserved.
const EXERCISES=[
{id:'f1',topic:'funciones',level:'Base',title:'Dominio con raíz y denominador',prompt:'Calcula el dominio de f(x)=√(x−2)/(x−5).',hint:'Impone a la vez radicando ≥ 0 y denominador ≠ 0.',solution:'x−2≥0 ⇒ x≥2.\nx−5≠0 ⇒ x≠5.\nDom(f)=[2,5)∪(5,∞).'},
{id:'f2',topic:'funciones',level:'PAU',title:'Composición con logaritmo',prompt:'Sean f(x)=x²+1 y g(x)=ln x. Calcula (g∘f)(x) y su dominio.',hint:'Primero aplica f y después g. Revisa si x²+1 puede ser ≤0.',solution:'(g∘f)(x)=ln(x²+1).\nComo x²+1>0 para todo x real, Dom=ℝ.'},
{id:'f3',topic:'funciones',level:'Examen real',title:'Función inversa',prompt:'Calcula la inversa de f(x)=(2x+1)/(x−3), indicando dominio y recorrido.',hint:'Despeja x: y(x−3)=2x+1.',solution:'yx−3y=2x+1 ⇒ x(y−2)=3y+1 ⇒ x=(3y+1)/(y−2).\nf⁻¹(x)=(3x+1)/(x−2).\nDom(f⁻¹)=ℝ−{2}; Rec(f⁻¹)=ℝ−{3}.'},
{id:'l1',topic:'limites',level:'Base',title:'Indeterminación 0/0',prompt:'Calcula lim x→2 (x²−4)/(x−2).',hint:'Factoriza el numerador como diferencia de cuadrados.',solution:'(x²−4)/(x−2)=(x−2)(x+2)/(x−2)=x+2.\nEl límite es 4.'},
{id:'l2',topic:'limites',level:'PAU',title:'Continuidad con parámetro',prompt:'Halla a para que f sea continua en x=1:\nf(x)=ax+1 si x<1; f(x)=x²+2 si x≥1.',hint:'Iguala límite por la izquierda, límite por la derecha y f(1).',solution:'lim x→1⁻ f(x)=a+1.\nf(1)=1²+2=3.\na+1=3 ⇒ a=2.'},
{id:'l3',topic:'limites',level:'Examen real',title:'Asíntotas',prompt:'Estudia las asíntotas de f(x)=(2x²+1)/(x−1).',hint:'Vertical en el cero del denominador. Para la oblicua, divide polinomios.',solution:'Vertical: x=1, porque el denominador se anula y el numerador vale 3.\nDivisión: f(x)=2x+2+3/(x−1).\nAsíntota oblicua: y=2x+2.\nNo hay asíntota horizontal.'},
{id:'d1',topic:'derivadas',level:'Base',title:'Derivada polinómica',prompt:'Deriva f(x)=x³−4x+7.',hint:'Deriva término a término.',solution:'f′(x)=3x²−4.'},
{id:'d2',topic:'derivadas',level:'PAU',title:'Regla de la cadena',prompt:'Deriva f(x)=ln(x²+1).',hint:'La derivada de ln(u) es u′/u.',solution:'f′(x)=(2x)/(x²+1).'},
{id:'d3',topic:'derivadas',level:'Examen real',title:'Recta tangente',prompt:'Halla la recta tangente a f(x)=x·eˣ en x=0.',hint:'Necesitas f(0) y f′(0). Deriva como producto.',solution:'f(0)=0.\nf′(x)=eˣ+x·eˣ=eˣ(1+x), así f′(0)=1.\nTangente: y=x.'},
{id:'a1',topic:'aplicaciones',level:'Base',title:'Monotonía y extremos',prompt:'Estudia monotonía y extremos relativos de f(x)=x³−3x.',hint:'Factoriza f′(x)=3x²−3.',solution:'f′(x)=3(x−1)(x+1).\nCrece en (−∞,−1) y (1,∞); decrece en (−1,1).\nMáximo relativo (−1,2); mínimo relativo (1,−2).'},
{id:'a2',topic:'aplicaciones',level:'PAU',title:'Optimización',prompt:'Un rectángulo tiene perímetro 40 m. Halla sus dimensiones para que el área sea máxima.',hint:'Si un lado es x, el otro es 20−x.',solution:'A(x)=x(20−x)=20x−x².\nA′(x)=20−2x=0 ⇒ x=10.\nEl otro lado también mide 10 m. Es un cuadrado de área 100 m².'},
{id:'a3',topic:'aplicaciones',level:'Examen real',title:'Curvatura e inflexión',prompt:'Estudia la curvatura y los puntos de inflexión de f(x)=x⁴−6x².',hint:'Calcula f′′(x) y haz su tabla de signos.',solution:'f′(x)=4x³−12x; f′′(x)=12x²−12=12(x−1)(x+1).\nConvexa (∪) en (−∞,−1) y (1,∞).\nCóncava (∩) en (−1,1).\nInflexiones: (−1,−5) y (1,−5).'},
{id:'i1',topic:'integrales',level:'Base',title:'Integral inmediata',prompt:'Calcula ∫(3x²−2x+5)dx.',hint:'Integra término a término y no olvides +C.',solution:'∫(3x²−2x+5)dx=x³−x²+5x+C.'},
{id:'i2',topic:'integrales',level:'PAU',title:'Patrón f′/f',prompt:'Calcula ∫ 2x/(x²+1) dx.',hint:'El numerador es la derivada del denominador.',solution:'∫2x/(x²+1)dx=ln|x²+1|+C=ln(x²+1)+C.'},
{id:'i3',topic:'integrales',level:'Examen real',title:'Por partes definida',prompt:'Calcula ∫₀¹ x·eˣ dx.',hint:'Usa u=x y dv=eˣdx.',solution:'Una primitiva es (x−1)eˣ.\n∫₀¹x·eˣdx=[(x−1)eˣ]₀¹=0−(−1)=1.'},
{id:'i4',topic:'integrales',level:'Base',title:'Inmediatas mezcladas',prompt:'Calcula ∫(eˣ+cos x−1/x)dx.',hint:'Separa la suma y aplica tres fórmulas inmediatas.',solution:'∫(eˣ+cos x−1/x)dx=eˣ+sen x−ln|x|+C.'},
{id:'i5',topic:'integrales',level:'Base',title:'Ajustar una constante',prompt:'Calcula ∫cos(3x)dx.',hint:'La derivada de 3x es 3; compensa con 1/3 fuera.',solution:'∫cos(3x)dx=(1/3)sen(3x)+C.'},
{id:'i6',topic:'integrales',level:'PAU',title:'Cambio de variable',prompt:'Calcula ∫x√(x²+1)dx.',hint:'Haz t=x²+1; entonces dt=2x dx.',solution:'∫x√(x²+1)dx=(1/3)(x²+1)^(3/2)+C.'},
{id:'i7',topic:'integrales',level:'PAU',title:'Por partes con logaritmo',prompt:'Calcula ∫ln x dx.',hint:'Aunque va solo, usa u=ln x y dv=dx.',solution:'∫ln x dx=x ln x−x+C.'},
{id:'i8',topic:'integrales',level:'Examen real',title:'Por partes trigonométrica',prompt:'Calcula ∫x·sen x dx.',hint:'ALPES: u=x y dv=sen x dx.',solution:'∫x·sen x dx=−x cos x+sen x+C.'},
{id:'i9',topic:'integrales',level:'Examen real',title:'Cambio en integral definida',prompt:'Calcula ∫₀¹2x·e^(x²)dx.',hint:'Haz t=x² y cambia los límites: 0→0 y 1→1.',solution:'∫₀¹2x·e^(x²)dx=∫₀¹e^t dt=e−1.'},
{id:'r1',topic:'areas',level:'Base',title:'Área bajo una parábola',prompt:'Calcula el área bajo y=x² entre x=0 y x=2.',hint:'Aplica Barrow con F(x)=x³/3.',solution:'A=∫₀²x²dx=[x³/3]₀²=8/3 u².'},
{id:'r2',topic:'areas',level:'PAU',title:'Área entre dos funciones',prompt:'Calcula el área encerrada entre y=x e y=x².',hint:'Se cortan en x=0 y x=1; en ese intervalo x≥x².',solution:'A=∫₀¹(x−x²)dx=[x²/2−x³/3]₀¹=1/2−1/3=1/6 u².'},
{id:'r3',topic:'areas',level:'Examen real',title:'Área con valor absoluto',prompt:'Calcula el área entre y=x²−4 y el eje OX.',hint:'Corta al eje en x=−2 y x=2; entre ambos la función es negativa.',solution:'A=∫₋₂²| x²−4|dx=∫₋₂²(4−x²)dx.\n=[4x−x³/3]₋₂²=32/3 u².'}
];
// Formula render helpers and MathML formula data.
// MathML nativo: fracciones, raíces, límites e integrales con notación matemática real.
const V=x=>['sen','cos','tan','ln','arctan','arcsen'].includes(x)?`<mi mathvariant="normal">${x}</mi><mspace width="0.16em"/>`:`<mi>${x}</mi>`, N=x=>`<mn>${x}</mn>`, O=x=>`<mo>${x}</mo>`, TX=x=>`<mtext>${x}</mtext>`;
const R=(...a)=>`<mrow>${a.join('')}</mrow>`;
const FR=(a,b)=>`<mfrac><mrow>${a}</mrow><mrow>${b}</mrow></mfrac>`;
const PW=(a,b)=>`<msup><mrow>${a}</mrow><mrow>${b}</mrow></msup>`;
const SB=(a,b)=>`<msub><mrow>${a}</mrow><mrow>${b}</mrow></msub>`;
const SQ=a=>`<msqrt><mrow>${a}</mrow></msqrt>`;
const M=s=>`<math>${s}</math>`, MB=s=>`<math display="block">${s}</math>`;
const X=V('x'), Y=V('y'), FF=V('f'), GG=V('g');
const FX=R(FF,O('('),X,O(')')), GX=R(GG,O('('),X,O(')'));
const FDX=R(PW(FF,O('′')),O('('),X,O(')'));
const LIM=(to,expr)=>R(`<munder>${V('lim')}<mrow>${to}</mrow></munder>`,expr);
const INTD=(a,b,expr)=>R(`<msubsup>${O('∫')}<mrow>${a}</mrow><mrow>${b}</mrow></msubsup>`,expr);
const INTI=expr=>R(O('∫'),expr);
const FORMULA_CARDS={
funciones:[
['Dominio',MB(R(TX('Dom'),O('('),FF,O(')'),O('='),O('{'),X,O('∈'),V('ℝ'),O('|'),FX,TX(' existe'),O('}'))),'Valores de x para los que la función puede calcularse.'],
['Composición',MB(R(O('('),GG,O('∘'),FF,O(')'),O('('),X,O(')'),O('='),GG,O('('),FX,O(')'))),'Primero se aplica f; su resultado entra en g.'],
['Función inversa',MB(R(PW(FF,R(O('−'),N(1))),O('('),Y,O(')'),O('='),X,O('⇔'),FX,O('='),Y)),'Deshace lo que hace f. Se obtiene despejando x.']],
limites:[
['Indeterminación 0/0',MB(R(FR(N(0),N(0)),O('→'),TX('factorizar o racionalizar'))),'No es el resultado: es la señal de qué técnica usar.'],
['Indeterminación ∞/∞',MB(R(FR(V('∞'),V('∞')),O('→'),TX('comparar grados'))),'En cocientes de polinomios manda el término de mayor grado.'],
['Continuidad en un punto',MB(R(FF,O('('),V('a'),O(')'),O('='),LIM(R(X,O('→'),PW(V('a'),O('−'))),FX),O('='),LIM(R(X,O('→'),PW(V('a'),O('+'))),FX))),'Valor y límites laterales deben coincidir.']],
derivadas:[
['Producto',MB(R(PW(R(O('('),V('u'),V('v'),O(')')),O('′')),O('='),PW(V('u'),O('′')),V('v'),O('+'),V('u'),PW(V('v'),O('′')))),'Deriva uno, conserva el otro; después al revés.'],
['Cociente',MB(R(PW(R(O('('),FR(V('u'),V('v')),O(')')),O('′')),O('='),FR(R(PW(V('u'),O('′')),V('v'),O('−'),V('u'),PW(V('v'),O('′'))),PW(V('v'),N(2))))),'Ojo con el orden y con el signo menos.'],
['Regla de la cadena',MB(R(PW(R(O('['),GG,O('('),FX,O(')'),O(']')),O('′')),O('='),PW(GG,O('′')),O('('),FX,O(')'),O('·'),FDX)),'Deriva la función externa y multiplica por la interna.'],
['Recta tangente',MB(R(Y,O('−'),FF,O('('),V('a'),O(')'),O('='),PW(FF,O('′')),O('('),V('a'),O(')'),O('('),X,O('−'),V('a'),O(')'))),'Punto de tangencia y pendiente f′(a).']],
aplicaciones:[
['Crecimiento',MB(R(FDX,O('&gt;'),N(0),O('⇒'),FF,TX(' crece'))),'Derivada positiva: la función sube.'],
['Decrecimiento',MB(R(FDX,O('&lt;'),N(0),O('⇒'),FF,TX(' decrece'))),'Derivada negativa: la función baja.'],
['Curvatura',MB(R(PW(FF,O('′′')),O('('),X,O(')'),O('&gt;'),N(0),O('⇒'),TX('convexa ∪'))),'Segunda derivada positiva: forma de cuenco.'],
['Curvatura',MB(R(PW(FF,O('′′')),O('('),X,O(')'),O('&lt;'),N(0),O('⇒'),TX('cóncava ∩'))),'Segunda derivada negativa: forma de sombrero.']],
integrales:[
['Linealidad',MB(R(INTI(R(O('('),V('a'),FX,O('+'),V('b'),GX,O(')'),V('d'),X)),O('='),V('a'),INTI(R(FX,V('d'),X)),O('+'),V('b'),INTI(R(GX,V('d'),X)))),'Separa sumas y saca constantes. Es siempre el primer paso.'],
['Constante',MB(R(INTI(R(V('k'),V('d'),X)),O('='),V('k'),X,O('+'),V('C'))),'Una constante se convierte en k·x.'],
['Potencia',MB(R(INTI(R(PW(X,V('n')),V('d'),X)),O('='),FR(PW(X,R(V('n'),O('+'),N(1))),R(V('n'),O('+'),N(1))),O('+'),V('C'),TX(' si n≠−1'))),'Sube el exponente y divide entre el nuevo exponente.'],
['Inverso de x',MB(R(INTI(R(FR(N(1),X),V('d'),X)),O('='),V('ln'),O('|'),X,O('|'),O('+'),V('C'))),'Es el caso especial n=−1 de la potencia.'],
['Exponencial eˣ',MB(R(INTI(R(PW(V('e'),X),V('d'),X)),O('='),PW(V('e'),X),O('+'),V('C'))),'La exponencial natural se queda igual.'],
['Exponencial aˣ',MB(R(INTI(R(PW(V('a'),X),V('d'),X)),O('='),FR(PW(V('a'),X),R(V('ln'),V('a'))),O('+'),V('C'))),'Si la base no es e, divide entre ln a.'],
['Seno',MB(R(INTI(R(V('sen'),X,V('d'),X)),O('='),O('−'),V('cos'),X,O('+'),V('C'))),'Cuidado: aparece un signo menos.'],
['Coseno',MB(R(INTI(R(V('cos'),X,V('d'),X)),O('='),V('sen'),X,O('+'),V('C'))),'El coseno se convierte en seno.'],
['Tangente',MB(R(INTI(R(V('tan'),X,V('d'),X)),O('='),O('−'),V('ln'),O('|'),V('cos'),X,O('|'),O('+'),V('C'))),'Sale del patrón f′/f escribiendo tan x=sen x/cos x.'],
['Secante al cuadrado',MB(R(INTI(R(FR(N(1),PW(R(V('cos'),X),N(2))),V('d'),X)),O('='),V('tan'),X,O('+'),V('C'))),'También se escribe ∫(1+tan²x)dx=tan x+C.'],
['Arcotangente',MB(R(INTI(R(FR(N(1),R(N(1),O('+'),PW(X,N(2)))),V('d'),X)),O('='),V('arctan'),X,O('+'),V('C'))),'Denominador 1+x²: piensa en arcotangente.'],
['Arcoseno',MB(R(INTI(R(FR(N(1),SQ(R(N(1),O('−'),PW(X,N(2))))),V('d'),X)),O('='),V('arcsen'),X,O('+'),V('C'))),'Raíz de 1−x² en el denominador: piensa en arcoseno.'],
['Potencia compuesta',MB(R(INTI(R(FDX,O('·'),PW(FX,V('n')),V('d'),X)),O('='),FR(PW(FX,R(V('n'),O('+'),N(1))),R(V('n'),O('+'),N(1))),O('+'),V('C'))),'Función elevada a n acompañada por su derivada.'],
['Derivada entre función',MB(R(INTI(R(FR(FDX,FX),V('d'),X)),O('='),V('ln'),O('|'),FX,O('|'),O('+'),V('C'))),'Numerador = derivada del denominador: logaritmo.'],
['Exponencial compuesta',MB(R(INTI(R(FDX,O('·'),PW(V('e'),FX),V('d'),X)),O('='),PW(V('e'),FX),O('+'),V('C'))),'La derivada del exponente acompaña a la exponencial.'],
['Seno compuesto',MB(R(INTI(R(FDX,O('·'),V('sen'),FX,V('d'),X)),O('='),O('−'),V('cos'),FX,O('+'),V('C'))),'Derivada interna por seno de la función.'],
['Coseno compuesto',MB(R(INTI(R(FDX,O('·'),V('cos'),FX,V('d'),X)),O('='),V('sen'),FX,O('+'),V('C'))),'Derivada interna por coseno de la función.'],
['Arcotangente compuesta',MB(R(INTI(R(FR(FDX,R(N(1),O('+'),PW(FX,N(2)))),V('d'),X)),O('='),V('arctan'),FX,O('+'),V('C'))),'Derivada arriba y 1+f² abajo.'],
['Arcoseno compuesto',MB(R(INTI(R(FR(FDX,SQ(R(N(1),O('−'),PW(FX,N(2))))),V('d'),X)),O('='),V('arcsen'),FX,O('+'),V('C'))),'Derivada arriba y raíz de 1−f² abajo.'],
['Cambio de variable',MB(R(V('t'),O('='),FX,O(','),TX(' '),V('dt'),O('='),FDX,V('d'),X)),'Úsalo cuando dentro hay una función compuesta y fuera aparece su derivada, exacta o casi.'],
['Por partes',MB(R(INTI(R(V('u'),V('d'),V('v'))),O('='),V('u'),V('v'),O('−'),INTI(R(V('v'),V('d'),V('u'))))),'Úsalo en productos de familias distintas: polinomio por exponencial/trigonométrica, o logaritmo solo.'],
['Integral definida',MB(R(INTD(V('a'),V('b'),R(FX,V('d'),X)),O('='),PW(FF,TX('')),O('('),V('b'),O(')'),O('−'),PW(FF,TX('')),O('('),V('a'),O(')'))),'Regla de Barrow: primitiva en el límite superior menos primitiva en el inferior.']],
areas:[
['Área bajo una curva',MB(R(V('A'),O('='),INTD(V('a'),V('b'),R(O('|'),FX,O('|'),V('d'),X)))),'El valor absoluto evita áreas negativas.'],
['Área entre funciones',MB(R(V('A'),O('='),INTD(V('a'),V('b'),R(O('|'),FX,O('−'),GX,O('|'),V('d'),X)))),'Integra la distancia vertical entre ambas.'],
['Regla de Barrow',MB(R(INTD(V('a'),V('b'),R(FX,V('d'),X)),O('='),FF,O('('),V('b'),O(')'),O('−'),FF,O('('),V('a'),O(')'))),'Aquí F es una primitiva de f.']]} ;
const INTEGRAL_GUIDE=`
<h3 class="section-title"><span>★</span>Qué método uso: decisión en 10 segundos</h3>
<div class="decision-flow">
<article class="decision-card"><span class="dot">1</span><div><h4>Simplifica y separa</h4><p>Antes de elegir método, separa sumas, saca constantes y simplifica fracciones o potencias. Muchas integrales “difíciles” se vuelven inmediatas aquí.</p></div></article>
<article class="decision-card"><span class="dot">2</span><div><h4>Busca una función y su derivada</h4><p>Si ves una función compuesta acompañada por su derivada, es <b>inmediata compuesta</b>. No hace falta escribir el cambio de variable, aunque por dentro estás haciendo lo mismo.</p>${MB(R(INTI(R(FR(R(N(2),X),R(PW(X,N(2)),O('+'),N(1))),V('d'),X)),O('='),V('ln'),O('('),PW(X,N(2)),O('+'),N(1),O(')'),O('+'),V('C')))}</div></article>
<article class="decision-card"><span class="dot">3</span><div><h4>¿Falta solo una constante?</h4><p>Si la derivada interna está multiplicada por un número, ajusta fuera. Solo puedes inventar constantes, nunca una x que no esté.</p>${MB(R(INTI(R(V('cos'),O('('),N(3),X,O(')'),V('d'),X)),O('='),FR(N(1),N(3)),INTI(R(N(3),V('cos'),O('('),N(3),X,O(')'),V('d'),X)),O('='),FR(N(1),N(3)),V('sen'),O('('),N(3),X,O(')'),O('+'),V('C')))}</div></article>
<article class="decision-card"><span class="dot">4</span><div><h4>Cambio de variable</h4><p>Úsalo cuando dentro de una raíz, logaritmo, exponencial o trigonométrica hay una función <b>f(x)</b> y fuera aparece su derivada <b>f′(x)</b>, aunque sea con una constante distinta. Llama <b>t=f(x)</b>, calcula <b>dt=f′(x)dx</b> y reescribe toda la integral en t. Si es definida, cambia también los límites o vuelve a x antes de aplicar Barrow.</p>${MB(R(INTI(R(X,SQ(R(PW(X,N(2)),O('+'),N(1))),V('d'),X)),TX(' con t=x²+1')))}</div></article>
<article class="decision-card"><span class="dot">5</span><div><h4>Por partes</h4><p>Úsalo cuando hay un <b>producto de familias distintas</b> y ninguna es la derivada de la otra: polinomio por eˣ, polinomio por seno/coseno, o ln x / arctan x aunque vayan solos. Elige <b>u</b> para que al derivarla se simplifique y <b>dv</b> para que se pueda integrar.</p>${MB(R(INTI(R(X,O('·'),PW(V('e'),X),V('d'),X)),TX(' u=x, dv=eˣdx')))}</div></article>
<article class="decision-card"><span class="dot">6</span><div><h4>Si no encaja, mira el tipo especial</h4><p>Cociente de polinomios: divide si el numerador tiene grado mayor o igual y piensa en logaritmo/arcotangente o fracciones simples. Potencias de seno/coseno: identidades trigonométricas. Raíz cuadrática en denominador: completa cuadrados y busca arcoseno/arcotangente.</p></div></article>
</div>
<h3>Señales rápidas</h3>
<div class="signal-list">
<div class="signal"><p>${M(R(INTI(R(PW(X,N(3)),V('d'),X))))} , ${M(R(INTI(R(PW(V('e'),X),V('d'),X))))} , ${M(R(INTI(R(V('cos'),X,V('d'),X))))}</p><span class="method-tag">Inmediata</span></div>
<div class="signal"><p>${M(R(INTI(R(FDX,O('·'),PW(FX,V('n')),V('d'),X))))} o ${M(R(INTI(R(FR(FDX,FX),V('d'),X))))}</p><span class="method-tag">Inmediata compuesta</span></div>
<div class="signal"><p>Dentro hay ${M(R(PW(X,N(2)),O('+'),N(1)))} y fuera aparece una x que puede formar su derivada.</p><span class="method-tag change">Cambio t=x²+1</span></div>
<div class="signal"><p>${M(R(INTI(R(X,O('·'),V('sen'),X,V('d'),X))))} o ${M(R(INTI(R(PW(X,N(2)),O('·'),PW(V('e'),X),V('d'),X))))}</p><span class="method-tag parts">Por partes</span></div>
<div class="signal"><p>${M(R(INTI(R(V('ln'),X,V('d'),X))))} o ${M(R(INTI(R(V('arctan'),X,V('d'),X))))}</p><span class="method-tag parts">Por partes</span></div>
<div class="signal"><p>${M(R(INTI(R(FR(N(1),R(N(1),O('+'),PW(X,N(2)))),V('d'),X))))}</p><span class="method-tag">Arcotangente</span></div>
<div class="signal"><p>Cociente donde el numerador no es derivada del denominador.</p><span class="method-tag special">Dividir / fracciones</span></div>
</div>
<h3>La comparación que más se confunde</h3>
<div class="compare-grid">
<article class="compare-card"><span class="method-tag change">Cambio</span>${MB(R(INTI(R(N(2),X,PW(V('e'),PW(X,N(2))),V('d'),X))))}<p>El 2x es la derivada del exponente x². Inmediata compuesta o t=x².</p></article>
<article class="compare-card"><span class="method-tag parts">Por partes</span>${MB(R(INTI(R(X,O('·'),PW(V('e'),X),V('d'),X))))}<p>Producto polinomio por exponencial. u=x, dv=eˣdx.</p></article>
<article class="compare-card"><span class="method-tag special">No PAU</span>${MB(R(INTI(R(PW(V('e'),PW(X,N(2))),V('d'),X))))}<p>Sin el 2x no tiene primitiva elemental sencilla. En PAU no deberían pedirla así; no inventes una fórmula.</p></article>
</div>
<div class="key-idea"><span class="mark">u</span><div><b>Regla ALPES para elegir u en por partes</b><br>Arcoseno/arcotangente y Logaritmo primero; después Polinomio; después Exponencial; por último Seno/coseno. La idea es que u se simplifique al derivarla.</div></div>`;

const THEORY_EXAMPLES={
funciones:{title:'Dominio paso a paso',steps:[`Función: ${MB(R(FX,O('='),FR(SQ(R(X,O('−'),N(2))),R(X,O('−'),N(5)))))}`,`La raíz exige ${M(R(X,O('−'),N(2),O('≥'),N(0)))} , es decir, ${M(R(X,O('≥'),N(2)))}.`,`El denominador exige ${M(R(X,O('−'),N(5),O('≠'),N(0)))} , es decir, ${M(R(X,O('≠'),N(5)))}.`],result:MB(R(TX('Dom'),O('('),FF,O(')'),O('='),O('['),N(2),O(','),N(5),O(')'),O('∪'),O('('),N(5),O(','),V('∞'),O(')')))},
limites:{title:'Límite 0/0 paso a paso',steps:[MB(R(LIM(R(X,O('→'),N(2)),FR(R(PW(X,N(2)),O('−'),N(4)),R(X,O('−'),N(2)))))),'Al sustituir sale 0/0. Factoriza el numerador como diferencia de cuadrados.',MB(R(FR(R(PW(X,N(2)),O('−'),N(4)),R(X,O('−'),N(2))),O('='),FR(R(O('('),X,O('−'),N(2),O(')'),O('('),X,O('+'),N(2),O(')')),R(X,O('−'),N(2))),O('='),X,O('+'),N(2)))],result:MB(R(LIM(R(X,O('→'),N(2)),FR(R(PW(X,N(2)),O('−'),N(4)),R(X,O('−'),N(2)))),O('='),N(4)))},
derivadas:{title:'Cadena paso a paso',steps:[MB(R(FX,O('='),V('ln'),O('('),PW(X,N(2)),O('+'),N(1),O(')'))),'Función externa: logaritmo. Función interna: x²+1.',`Derivada externa: ${M(FR(N(1),R(PW(X,N(2)),O('+'),N(1))))}. Derivada interna: ${M(R(N(2),X))}.`],result:MB(R(FDX,O('='),FR(R(N(2),X),R(PW(X,N(2)),O('+'),N(1)))))},
aplicaciones:{title:'Extremos paso a paso',steps:[MB(R(FX,O('='),PW(X,N(3)),O('−'),N(3),X)),MB(R(FDX,O('='),N(3),PW(X,N(2)),O('−'),N(3),O('='),N(3),O('('),X,O('−'),N(1),O(')'),O('('),X,O('+'),N(1),O(')'))),'La derivada se anula en x=−1 y x=1. La tabla de signos da máximo en −1 y mínimo en 1.'],result:MB(R(TX('Máx. '),O('('),O('−'),N(1),O(','),N(2),O(')'),O(','),TX(' mín. '),O('('),N(1),O(','),O('−'),N(2),O(')')))},
integrales:{title:'Patrón f′/f paso a paso',steps:[MB(R(INTI(R(FR(R(N(2),X),R(PW(X,N(2)),O('+'),N(1))),V('d'),X)))),`Denominador: ${M(R(PW(X,N(2)),O('+'),N(1)))}. Su derivada es exactamente el numerador: ${M(R(N(2),X))}.`,'Por tanto, es el patrón derivada entre función.'],result:MB(R(INTI(R(FR(R(N(2),X),R(PW(X,N(2)),O('+'),N(1))),V('d'),X)),O('='),V('ln'),O('('),PW(X,N(2)),O('+'),N(1),O(')'),O('+'),V('C')))},
areas:{title:'Área entre funciones paso a paso',steps:['Las funciones y=x e y=x² se cortan en x=0 y x=1.','Entre 0 y 1, la recta y=x va por encima de la parábola y=x².',MB(R(V('A'),O('='),INTD(N(0),N(1),R(O('('),X,O('−'),PW(X,N(2)),O(')'),V('d'),X))))],result:MB(R(V('A'),O('='),FR(N(1),N(6)),TX(' u'),PW(TX(''),N(2))))}};
const THEORY_CHECKS={
funciones:{q:`¿Cuál es el dominio de ${M(R(FX,O('='),V('ln'),O('('),X,O('−'),N(3),O(')')))}?`,a:`Debe cumplirse ${M(R(X,O('−'),N(3),O('&gt;'),N(0)))} , así que ${MB(R(TX('Dom'),O('('),FF,O(')'),O('='),O('('),N(3),O(','),V('∞'),O(')')))}`},
limites:{q:'Para que una función a trozos sea continua en el punto de unión, ¿qué tres valores deben coincidir?',a:'El límite por la izquierda, el límite por la derecha y el valor de la función en ese punto.'},
derivadas:{q:`Deriva ${M(R(FX,O('='),PW(V('e'),PW(X,N(2)))))}.`,a:MB(R(FDX,O('='),N(2),X,PW(V('e'),PW(X,N(2)))))},
aplicaciones:{q:'Si f′(x) cambia de positiva a negativa en x=a, ¿qué hay en ese punto?',a:'Un máximo relativo, siempre que a pertenezca al dominio y la función sea continua allí.'},
integrales:{q:`Calcula ${M(R(INTI(R(N(3),PW(V('e'),R(N(3),X)),V('d'),X))))}.`,a:MB(R(INTI(R(N(3),PW(V('e'),R(N(3),X)),V('d'),X)),O('='),PW(V('e'),R(N(3),X)),O('+'),V('C')))},
areas:{q:'¿Por qué aparece el valor absoluto en la fórmula del área?',a:'Porque el área geométrica siempre es positiva, aunque la función quede bajo el eje OX o cambie qué función va encima.'}};
const RICH_EXERCISES={
f1:{prompt:`Calcula el dominio de ${MB(R(FX,O('='),FR(SQ(R(X,O('−'),N(2))),R(X,O('−'),N(5)))))}`,solution:`<div class="solution-step">Raíz: ${M(R(X,O('−'),N(2),O('≥'),N(0),O('⇒'),X,O('≥'),N(2)))}.</div><div class="solution-step">Denominador: ${M(R(X,O('−'),N(5),O('≠'),N(0),O('⇒'),X,O('≠'),N(5)))}.</div>${MB(R(TX('Dom'),O('('),FF,O(')'),O('='),O('['),N(2),O(','),N(5),O(')'),O('∪'),O('('),N(5),O(','),V('∞'),O(')')))}`},
f2:{prompt:`Sean ${M(R(FX,O('='),PW(X,N(2)),O('+'),N(1)))} y ${M(R(GX,O('='),V('ln'),X))}. Calcula ${M(R(O('('),GG,O('∘'),FF,O(')'),O('('),X,O(')')))} y su dominio.`,solution:`${MB(R(O('('),GG,O('∘'),FF,O(')'),O('('),X,O(')'),O('='),V('ln'),O('('),PW(X,N(2)),O('+'),N(1),O(')')))}<div class="solution-step">Como ${M(R(PW(X,N(2)),O('+'),N(1),O('&gt;'),N(0)))} para todo x real, el dominio es ℝ.</div>`},
f3:{prompt:`Calcula la inversa de ${MB(R(FX,O('='),FR(R(N(2),X,O('+'),N(1)),R(X,O('−'),N(3)))))} indicando dominio y recorrido.`,solution:`<div class="solution-step">${M(R(Y,O('('),X,O('−'),N(3),O(')'),O('='),N(2),X,O('+'),N(1)))} ⇒ ${M(R(X,O('('),Y,O('−'),N(2),O(')'),O('='),N(3),Y,O('+'),N(1)))}.</div>${MB(R(PW(FF,R(O('−'),N(1))),O('('),X,O(')'),O('='),FR(R(N(3),X,O('+'),N(1)),R(X,O('−'),N(2)))))}<div class="solution-step">Dominio de la inversa: ℝ−{2}. Recorrido: ℝ−{3}.</div>`},
l1:{prompt:`Calcula ${MB(R(LIM(R(X,O('→'),N(2)),FR(R(PW(X,N(2)),O('−'),N(4)),R(X,O('−'),N(2))))))}`,solution:`${MB(R(FR(R(PW(X,N(2)),O('−'),N(4)),R(X,O('−'),N(2))),O('='),X,O('+'),N(2)))}${MB(R(LIM(R(X,O('→'),N(2)),FR(R(PW(X,N(2)),O('−'),N(4)),R(X,O('−'),N(2)))),O('='),N(4)))}`},
l2:{prompt:`Halla a para que f sea continua en x=1:${MB(R(FX,O('='),O('{'),TX('ax+1 si x&lt;1'),TX(' '),PW(X,N(2)),TX('+2 si x≥1')))}`,solution:`<div class="solution-step">Por la izquierda: ${M(R(LIM(R(X,O('→'),PW(N(1),O('−'))),FX),O('='),V('a'),O('+'),N(1)))}.</div><div class="solution-step">Valor en 1: ${M(R(FF,O('('),N(1),O(')'),O('='),N(3)))}.</div>${MB(R(V('a'),O('+'),N(1),O('='),N(3),O('⇒'),V('a'),O('='),N(2)))}`},
l3:{prompt:`Estudia las asíntotas de ${MB(R(FX,O('='),FR(R(N(2),PW(X,N(2)),O('+'),N(1)),R(X,O('−'),N(1)))))}`,solution:`<div class="solution-step">Vertical: x=1.</div>${MB(R(FX,O('='),N(2),X,O('+'),N(2),O('+'),FR(N(3),R(X,O('−'),N(1)))))}<div class="solution-step">Asíntota oblicua: y=2x+2. No hay horizontal.</div>`},
d1:{prompt:`Deriva ${MB(R(FX,O('='),PW(X,N(3)),O('−'),N(4),X,O('+'),N(7)))}`,solution:MB(R(FDX,O('='),N(3),PW(X,N(2)),O('−'),N(4)))},
d2:{prompt:`Deriva ${MB(R(FX,O('='),V('ln'),O('('),PW(X,N(2)),O('+'),N(1),O(')')))}`,solution:MB(R(FDX,O('='),FR(R(N(2),X),R(PW(X,N(2)),O('+'),N(1)))))},
d3:{prompt:`Halla la recta tangente a ${M(R(FX,O('='),X,O('·'),PW(V('e'),X)))} en x=0.`,solution:`<div class="solution-step">${M(R(FF,O('('),N(0),O(')'),O('='),N(0)))} y ${M(R(FDX,O('='),PW(V('e'),X),O('('),N(1),O('+'),X,O(')')))}, así ${M(R(PW(FF,O('′')),O('('),N(0),O(')'),O('='),N(1)))}.</div>${MB(R(Y,O('='),X))}`},
a1:{prompt:`Estudia monotonía y extremos relativos de ${MB(R(FX,O('='),PW(X,N(3)),O('−'),N(3),X))}`,solution:`${MB(R(FDX,O('='),N(3),PW(X,N(2)),O('−'),N(3),O('='),N(3),O('('),X,O('−'),N(1),O(')'),O('('),X,O('+'),N(1),O(')')))}<div class="solution-step">Crece en (−∞,−1) y (1,∞); decrece en (−1,1).</div><div class="solution-step">Máximo relativo (−1,2); mínimo relativo (1,−2).</div>`},
a2:{prompt:'Un rectángulo tiene perímetro 40 m. Halla sus dimensiones para que el área sea máxima.',solution:`<div class="solution-step">Si un lado es x, el otro es 20−x.</div>${MB(R(V('A'),O('('),X,O(')'),O('='),X,O('('),N(20),O('−'),X,O(')'),O('='),N(20),X,O('−'),PW(X,N(2))))}${MB(R(PW(V('A'),O('′')),O('('),X,O(')'),O('='),N(20),O('−'),N(2),X,O('='),N(0),O('⇒'),X,O('='),N(10)))}<div class="solution-step">Es un cuadrado de 10 m × 10 m, con área 100 m².</div>`},
a3:{prompt:`Estudia curvatura e inflexiones de ${MB(R(FX,O('='),PW(X,N(4)),O('−'),N(6),PW(X,N(2))))}`,solution:`${MB(R(PW(FF,O('′′')),O('('),X,O(')'),O('='),N(12),PW(X,N(2)),O('−'),N(12),O('='),N(12),O('('),X,O('−'),N(1),O(')'),O('('),X,O('+'),N(1),O(')')))}<div class="solution-step">Convexa ∪ en (−∞,−1) y (1,∞); cóncava ∩ en (−1,1).</div><div class="solution-step">Inflexiones: (−1,−5) y (1,−5).</div>`},
i1:{prompt:`Calcula ${MB(R(INTI(R(O('('),N(3),PW(X,N(2)),O('−'),N(2),X,O('+'),N(5),O(')'),V('d'),X))))}`,solution:MB(R(INTI(R(O('('),N(3),PW(X,N(2)),O('−'),N(2),X,O('+'),N(5),O(')'),V('d'),X)),O('='),PW(X,N(3)),O('−'),PW(X,N(2)),O('+'),N(5),X,O('+'),V('C')))},
i2:{prompt:`Calcula ${MB(R(INTI(R(FR(R(N(2),X),R(PW(X,N(2)),O('+'),N(1))),V('d'),X))))}`,solution:MB(R(INTI(R(FR(R(N(2),X),R(PW(X,N(2)),O('+'),N(1))),V('d'),X)),O('='),V('ln'),O('('),PW(X,N(2)),O('+'),N(1),O(')'),O('+'),V('C')))},
i3:{prompt:`Calcula ${MB(R(INTD(N(0),N(1),R(X,O('·'),PW(V('e'),X),V('d'),X))))}`,solution:`<div class="solution-step">Por partes, una primitiva es ${M(R(O('('),X,O('−'),N(1),O(')'),PW(V('e'),X)))}.</div>${MB(R(INTD(N(0),N(1),R(X,O('·'),PW(V('e'),X),V('d'),X)),O('='),O('['),O('('),X,O('−'),N(1),O(')'),PW(V('e'),X),O(']'),SB(TX(''),N(0)),PW(TX(''),N(1)),O('='),N(1)))}`},
i4:{prompt:`Calcula ${MB(R(INTI(R(O('('),PW(V('e'),X),O('+'),V('cos'),X,O('−'),FR(N(1),X),O(')'),V('d'),X))))}`,solution:`<div class="solution-step">Separa la suma y aplica eˣ, coseno y 1/x.</div>${MB(R(INTI(R(O('('),PW(V('e'),X),O('+'),V('cos'),X,O('−'),FR(N(1),X),O(')'),V('d'),X)),O('='),PW(V('e'),X),O('+'),V('sen'),X,O('−'),V('ln'),O('|'),X,O('|'),O('+'),V('C')))}`},
i5:{prompt:`Calcula ${MB(R(INTI(R(V('cos'),O('('),N(3),X,O(')'),V('d'),X))))}`,solution:`<div class="solution-step">Falta la derivada interna 3; se compensa con 1/3 fuera.</div>${MB(R(INTI(R(V('cos'),O('('),N(3),X,O(')'),V('d'),X)),O('='),FR(N(1),N(3)),V('sen'),O('('),N(3),X,O(')'),O('+'),V('C')))}`},
i6:{prompt:`Calcula ${MB(R(INTI(R(X,SQ(R(PW(X,N(2)),O('+'),N(1))),V('d'),X))))}`,solution:`<div class="solution-step">Cambio: ${M(R(V('t'),O('='),PW(X,N(2)),O('+'),N(1)))} , ${M(R(V('dt'),O('='),N(2),X,V('d'),X))}.</div>${MB(R(INTI(R(X,SQ(R(PW(X,N(2)),O('+'),N(1))),V('d'),X)),O('='),FR(N(1),N(2)),INTI(R(SQ(V('t')),V('d'),V('t'))),O('='),FR(N(1),N(3)),PW(R(O('('),PW(X,N(2)),O('+'),N(1),O(')')),FR(N(3),N(2))),O('+'),V('C')))}`},
i7:{prompt:`Calcula ${MB(R(INTI(R(V('ln'),X,V('d'),X))))}`,solution:`<div class="solution-step">Por partes: ${M(R(V('u'),O('='),V('ln'),X))} , ${M(R(V('d'),V('v'),O('='),V('d'),X))}; entonces ${M(R(V('d'),V('u'),O('='),FR(V('d'),X),X))} y ${M(R(V('v'),O('='),X))}.</div>${MB(R(INTI(R(V('ln'),X,V('d'),X)),O('='),X,V('ln'),X,O('−'),INTI(R(V('d'),X)),O('='),X,V('ln'),X,O('−'),X,O('+'),V('C')))}`},
i8:{prompt:`Calcula ${MB(R(INTI(R(X,O('·'),V('sen'),X,V('d'),X))))}`,solution:`<div class="solution-step">Por partes: ${M(R(V('u'),O('='),X))} , ${M(R(V('d'),V('v'),O('='),V('sen'),X,V('d'),X))}; ${M(R(V('v'),O('='),O('−'),V('cos'),X))}.</div>${MB(R(INTI(R(X,O('·'),V('sen'),X,V('d'),X)),O('='),O('−'),X,V('cos'),X,O('+'),INTI(R(V('cos'),X,V('d'),X)),O('='),O('−'),X,V('cos'),X,O('+'),V('sen'),X,O('+'),V('C')))}`},
i9:{prompt:`Calcula ${MB(R(INTD(N(0),N(1),R(N(2),X,PW(V('e'),PW(X,N(2))),V('d'),X))))}`,solution:`<div class="solution-step">Cambio ${M(R(V('t'),O('='),PW(X,N(2))))}; límites: x=0→t=0 y x=1→t=1.</div>${MB(R(INTD(N(0),N(1),R(N(2),X,PW(V('e'),PW(X,N(2))),V('d'),X)),O('='),INTD(N(0),N(1),R(PW(V('e'),V('t')),V('d'),V('t'))),O('='),V('e'),O('−'),N(1)))}`},
r1:{prompt:`Calcula el área bajo ${M(R(Y,O('='),PW(X,N(2))))} entre x=0 y x=2.`,solution:`${MB(R(V('A'),O('='),INTD(N(0),N(2),R(PW(X,N(2)),V('d'),X)),O('='),O('['),FR(PW(X,N(3)),N(3)),O(']'),SB(TX(''),N(0)),PW(TX(''),N(2)),O('='),FR(N(8),N(3)),TX(' u²')))}`},
r2:{prompt:'Calcula el área encerrada entre y=x e y=x².',solution:`<div class="solution-step">Se cortan en x=0 y x=1; entre ambos, x≥x².</div>${MB(R(V('A'),O('='),INTD(N(0),N(1),R(O('('),X,O('−'),PW(X,N(2)),O(')'),V('d'),X)),O('='),FR(N(1),N(6)),TX(' u²')))}`},
r3:{prompt:`Calcula el área entre ${M(R(Y,O('='),PW(X,N(2)),O('−'),N(4)))} y el eje OX.`,solution:`<div class="solution-step">Corta al eje en x=−2 y x=2; entre ambos la función es negativa.</div>${MB(R(V('A'),O('='),INTD(R(O('−'),N(2)),N(2),R(O('('),N(4),O('−'),PW(X,N(2)),O(')'),V('d'),X)),O('='),FR(N(32),N(3)),TX(' u²')))}`}};

const FORMULA_GROUPS={
'Linealidad':'1 · Básicas','Constante':'1 · Básicas','Potencia':'1 · Básicas','Inverso de x':'1 · Básicas','Exponencial eˣ':'1 · Básicas','Exponencial aˣ':'1 · Básicas',
'Seno':'2 · Trigonométricas','Coseno':'2 · Trigonométricas','Tangente':'2 · Trigonométricas','Secante al cuadrado':'2 · Trigonométricas',
'Arcotangente':'3 · Inversas','Arcoseno':'3 · Inversas',
'Potencia compuesta':'4 · Compuestas con f(x)','Derivada entre función':'4 · Compuestas con f(x)','Exponencial compuesta':'4 · Compuestas con f(x)','Seno compuesto':'4 · Compuestas con f(x)','Coseno compuesto':'4 · Compuestas con f(x)','Arcotangente compuesta':'4 · Compuestas con f(x)','Arcoseno compuesto':'4 · Compuestas con f(x)',
'Cambio de variable':'5 · Métodos','Por partes':'5 · Métodos','Integral definida':'5 · Métodos'};
const FORMULA_EXAMPLES={
'Linealidad':MB(R(INTI(R(O('('),N(3),X,O('+'),V('cos'),X,O(')'),V('d'),X)),O('='),FR(N(3),N(2)),PW(X,N(2)),O('+'),V('sen'),X,O('+'),V('C'))),
'Constante':MB(R(INTI(R(N(5),V('d'),X)),O('='),N(5),X,O('+'),V('C'))),
'Potencia':MB(R(INTI(R(PW(X,N(4)),V('d'),X)),O('='),FR(PW(X,N(5)),N(5)),O('+'),V('C'))),
'Inverso de x':MB(R(INTI(R(FR(N(1),X),V('d'),X)),O('='),V('ln'),O('|'),X,O('|'),O('+'),V('C'))),
'Exponencial eˣ':MB(R(INTI(R(PW(V('e'),X),V('d'),X)),O('='),PW(V('e'),X),O('+'),V('C'))),
'Exponencial aˣ':MB(R(INTI(R(PW(N(2),X),V('d'),X)),O('='),FR(PW(N(2),X),R(V('ln'),N(2))),O('+'),V('C'))),
'Seno':MB(R(INTI(R(V('sen'),X,V('d'),X)),O('='),O('−'),V('cos'),X,O('+'),V('C'))),
'Coseno':MB(R(INTI(R(V('cos'),X,V('d'),X)),O('='),V('sen'),X,O('+'),V('C'))),
'Tangente':MB(R(INTI(R(V('tan'),X,V('d'),X)),O('='),O('−'),V('ln'),O('|'),V('cos'),X,O('|'),O('+'),V('C'))),
'Secante al cuadrado':MB(R(INTI(R(FR(N(1),PW(R(V('cos'),X),N(2))),V('d'),X)),O('='),V('tan'),X,O('+'),V('C'))),
'Arcotangente':MB(R(INTI(R(FR(N(1),R(N(1),O('+'),PW(X,N(2)))),V('d'),X)),O('='),V('arctan'),X,O('+'),V('C'))),
'Arcoseno':MB(R(INTI(R(FR(N(1),SQ(R(N(1),O('−'),PW(X,N(2))))),V('d'),X)),O('='),V('arcsen'),X,O('+'),V('C'))),
'Potencia compuesta':MB(R(INTI(R(N(2),X,PW(R(O('('),PW(X,N(2)),O('+'),N(1),O(')')),N(3)),V('d'),X)),O('='),FR(PW(R(O('('),PW(X,N(2)),O('+'),N(1),O(')')),N(4)),N(4)),O('+'),V('C'))),
'Derivada entre función':MB(R(INTI(R(FR(R(N(2),X),R(PW(X,N(2)),O('+'),N(1))),V('d'),X)),O('='),V('ln'),O('('),PW(X,N(2)),O('+'),N(1),O(')'),O('+'),V('C'))),
'Exponencial compuesta':MB(R(INTI(R(N(2),X,PW(V('e'),PW(X,N(2))),V('d'),X)),O('='),PW(V('e'),PW(X,N(2))),O('+'),V('C'))),
'Seno compuesto':MB(R(INTI(R(N(3),V('sen'),O('('),N(3),X,O(')'),V('d'),X)),O('='),O('−'),V('cos'),O('('),N(3),X,O(')'),O('+'),V('C'))),
'Coseno compuesto':MB(R(INTI(R(N(3),V('cos'),O('('),N(3),X,O(')'),V('d'),X)),O('='),V('sen'),O('('),N(3),X,O(')'),O('+'),V('C'))),
'Arcotangente compuesta':MB(R(INTI(R(FR(N(2),R(N(1),O('+'),PW(R(O('('),N(2),X,O(')')),N(2)))),V('d'),X)),O('='),V('arctan'),O('('),N(2),X,O(')'),O('+'),V('C'))),
'Arcoseno compuesto':MB(R(INTI(R(FR(N(2),SQ(R(N(1),O('−'),PW(R(O('('),N(2),X,O(')')),N(2))))),V('d'),X)),O('='),V('arcsen'),O('('),N(2),X,O(')'),O('+'),V('C'))),
'Cambio de variable':MB(R(INTI(R(X,SQ(R(PW(X,N(2)),O('+'),N(1))),V('d'),X)),TX(' t=x²+1'))),
'Por partes':MB(R(INTI(R(X,O('·'),PW(V('e'),X),V('d'),X)),TX(' u=x, dv=eˣdx'))),
'Integral definida':MB(R(INTD(N(0),N(1),R(PW(X,N(2)),V('d'),X)),O('='),FR(N(1),N(3))))};
function formulaSection(t){
 const cards=FORMULA_CARDS[t.id].map(([label,math,note])=>({label,math,note,group:FORMULA_GROUPS[label]||'Esenciales'}));
 const groups=['Todas',...new Set(cards.map(c=>c.group))];
 const active=groups.includes(state.formulaGroup)?state.formulaGroup:'Todas';
 const visible=cards.filter(c=>active==='Todas'||c.group===active);
 let lastGroup='';
 const rows=visible.map(c=>{
  const heading=c.group!==lastGroup?`<h4 class="formula-group-title">${c.group}</h4>`:'';
  lastGroup=c.group;
  const example=FORMULA_EXAMPLES[c.label]||'<p>Aplica la fórmula sustituyendo los datos del ejercicio.</p>';
  return `${heading}<article class="formula-row" data-formula-row data-search="${esc((c.label+' '+c.note+' '+c.group).toLowerCase())}">
   <div class="formula-row-head"><h4>${c.label}</h4><span class="formula-group-tag">${c.group}</span></div>
   <div class="formula-display">${c.math}</div>
   <div class="formula-meta"><div><b>Cuándo usarla</b><p>${c.note}</p></div><div><b>Ejemplo rápido</b>${example}</div></div>
  </article>`;
 }).join('');
 return `<div class="formula-tools"><input class="formula-search" id="formulaSearch" type="search" placeholder="Buscar fórmula: potencia, seno, por partes…" aria-label="Buscar fórmula">
 ${groups.length>2?`<div class="formula-filters">${groups.map(g=>`<button class="formula-filter ${g===active?'active':''}" data-formula-group="${g}">${g}</button>`).join('')}</div>`:''}</div>
 <div class="formula-list">${rows}</div><div class="formula-empty" id="formulaEmpty">No hay fórmulas con esa búsqueda.</div>`;
}

// Temario completo Matemáticas II PAU: Álgebra, Geometría y Probabilidad/Estadística.
const BLOCKS=[
{id:'analisis',title:'Análisis',desc:'Funciones, límites, derivadas, integrales y áreas.',weight:'2 ejercicios en el examen'},
{id:'algebra',title:'Álgebra',desc:'Matrices, determinantes, rango y sistemas.',weight:'1 ejercicio en el examen'},
{id:'geometria',title:'Geometría',desc:'Vectores, rectas, planos, distancias y volúmenes.',weight:'1 ejercicio en el examen'},
{id:'probabilidad',title:'Probabilidad y Estadística',desc:'Probabilidad, Bayes, binomial y normal.',weight:'1 ejercicio en el examen'}];
TOPICS.forEach(t=>t.block='analisis');
const MAT=rows=>`<mfenced open="(" close=")"><mtable>${rows.map(r=>`<mtr>${r.map(c=>`<mtd>${c}</mtd>`).join('')}</mtr>`).join('')}</mtable></mfenced>`;
const DETM=rows=>`<mfenced open="|" close="|"><mtable>${rows.map(r=>`<mtr>${r.map(c=>`<mtd>${c}</mtd>`).join('')}</mtr>`).join('')}</mtable></mfenced>`;
TOPICS.push(
{id:'matrices',block:'algebra',num:'A1',title:'Matrices',desc:'Operaciones, traspuesta, inversa y ecuaciones matriciales.',idea:'En matrices el orden importa: AB no suele ser BA.',method:['Comprueba dimensiones antes de sumar o multiplicar.','Multiplica filas por columnas.','Para invertir, comprueba determinante distinto de cero.','En AX=B multiplica por A⁻¹ por la izquierda; en XA=B, por la derecha.'],errors:['Multiplicar matrices elemento a elemento.','Cambiar el orden al despejar una ecuación matricial.','Intentar invertir una matriz singular.']},
{id:'determinantes',block:'algebra',num:'A2',title:'Determinantes y rango',desc:'Determinante, propiedades, menores y rango.',idea:'El determinante decide si una matriz cuadrada tiene inversa; el rango cuenta filas independientes.',method:['En 2×2 usa ad−bc; en 3×3, Sarrus o adjuntos.','Usa propiedades para crear ceros antes de desarrollar.','Para el rango busca el mayor menor no nulo.','Si det(A)≠0, A es invertible y su rango es máximo.'],errors:['Aplicar Sarrus a matrices 4×4.','Olvidar que intercambiar filas cambia el signo.','Confundir rango con determinante.']},
{id:'sistemas',block:'algebra',num:'A3',title:'Sistemas de ecuaciones',desc:'Gauss, Rouché-Frobenius, Cramer y parámetros.',idea:'Compara rango de A y rango de la ampliada antes de resolver.',method:['Escribe el sistema como AX=B.','Calcula rangos o escalona por Gauss.','Aplica Rouché-Frobenius para clasificar.','Si hay parámetro, estudia primero los valores que anulan el determinante.','Resuelve y comprueba en las ecuaciones originales.'],errors:['Dividir entre una expresión con parámetro sin estudiar cuándo vale cero.','Dar una solución única en un sistema compatible indeterminado.','No comprobar la solución.']},
{id:'vectores',block:'geometria',num:'G1',title:'Vectores',desc:'Módulo, producto escalar, vectorial y mixto.',idea:'Escalar mide ángulo; vectorial da perpendicular y área; mixto da volumen.',method:['Calcula componentes restando origen a extremo.','Usa escalar para ángulos y perpendicularidad.','Usa vectorial para normal a un plano y áreas.','Usa mixto para volúmenes y coplanaridad.'],errors:['Confundir punto y vector.','Olvidar el valor absoluto en áreas y volúmenes.','Usar grados/radianes sin coherencia.']},
{id:'rectas-planos',block:'geometria',num:'G2',title:'Rectas y planos',desc:'Ecuaciones paramétricas, implícitas y posiciones relativas.',idea:'Una recta es punto + dirección; un plano es punto + vector normal.',method:['Extrae punto y director/normal de cada ecuación.','Pasa a paramétricas para sustituir e intersectar.','Compara directores y normales para paralelismo/perpendicularidad.','Resuelve el sistema para posiciones relativas.'],errors:['Tomar coeficientes del plano como punto.','Confundir director de recta con normal del plano.','No comprobar si un punto pertenece.']},
{id:'distancias',block:'geometria',num:'G3',title:'Distancias, ángulos y volúmenes',desc:'Distancias, áreas, volúmenes y problemas métricos.',idea:'Dibuja la figura y decide qué producto vectorial o fórmula métrica encaja.',method:['Identifica punto, recta, plano o figura.','Elige fórmula de distancia o ángulo.','Para áreas usa módulo del vectorial; para volúmenes, mixto.','Expresa distancias en unidades, áreas en u² y volúmenes en u³.'],errors:['Dar distancia negativa.','Olvidar dividir entre 2 en triángulo o entre 6 en tetraedro.','Confundir ángulo con su suplementario.']},
{id:'probabilidad',block:'probabilidad',num:'P1',title:'Probabilidad y Bayes',desc:'Sucesos, condicionada, total y teorema de Bayes.',idea:'Bayes invierte la condición: de P(positivo|enfermo) a P(enfermo|positivo).',method:['Define sucesos con letras y escribe los datos.','Dibuja árbol o tabla de contingencia.','Usa probabilidad total para el denominador.','Aplica Bayes y interpreta el resultado.'],errors:['Confundir P(A|B) con P(B|A).','Sumar probabilidades de sucesos no excluyentes sin restar intersección.','Olvidar el complementario.']},
{id:'binomial',block:'probabilidad',num:'P2',title:'Distribución binomial',desc:'Éxitos en n pruebas independientes.',idea:'Binomial = repetir la misma prueba independiente n veces y contar éxitos.',method:['Identifica n, p y qué cuenta X.','Usa combinaciones para exactamente k éxitos.','Para al menos uno usa el complementario.','Media np y varianza np(1−p).'],errors:['Usar binomial si p cambia en cada extracción sin reposición.','Olvidar el coeficiente combinatorio.','Confundir exactamente, como máximo y al menos.']},
{id:'normal',block:'probabilidad',num:'P3',title:'Distribución normal',desc:'Tipificación, tabla normal y percentiles.',idea:'Tipifica siempre: convierte X en Z restando la media y dividiendo entre la desviación típica.',method:['Identifica media μ y desviación σ.','Calcula z=(x−μ)/σ.','Dibuja el área pedida.','Usa simetría y tabla de la normal estándar.','En percentiles, busca z en la tabla y deshaz la tipificación.'],errors:['Dividir entre la varianza en vez de σ.','Leer la tabla al revés en colas izquierdas.','Olvidar corrección de continuidad al aproximar binomial.']});
Object.assign(FORMULA_CARDS,{
matrices:[
['Producto de matrices',MB(R(V('C'),O('='),V('A'),V('B'),TX(' fila por columna'))),'Solo si columnas de A = filas de B.'],
['Inversa',MB(R(V('A'),PW(V('A'),R(O('−'),N(1))),O('='),PW(V('A'),R(O('−'),N(1))),V('A'),O('='),V('I'))),'Existe solo si det(A)≠0.'],
['Ecuación AX=B',MB(R(V('A'),V('X'),O('='),V('B'),O('⇒'),V('X'),O('='),PW(V('A'),R(O('−'),N(1))),V('B'))),'Multiplica por la inversa por la izquierda.'],
['Ecuación XA=B',MB(R(V('X'),V('A'),O('='),V('B'),O('⇒'),V('X'),O('='),V('B'),PW(V('A'),R(O('−'),N(1))))),'Multiplica por la inversa por la derecha.']],
determinantes:[
['Determinante 2×2',MB(R(DETM([[V('a'),V('b')],[V('c'),V('d')]]),O('='),V('a'),V('d'),O('−'),V('b'),V('c'))),'Diagonal principal menos secundaria.'],
['Inversa con adjunta',MB(R(PW(V('A'),R(O('−'),N(1))),O('='),FR(N(1),R(TX('det'),V('A'))),PW(TX('Adj'),V('A')),TX(' traspuesta'))),'Adjunta traspuesta dividida entre el determinante.'],
['Rango',MB(R(TX('rg'),V('A'),O('='),TX('orden del mayor menor no nulo'))),'Busca menores no nulos de mayor tamaño.']],
sistemas:[
['Forma matricial',MB(R(V('A'),V('X'),O('='),V('B'))),'A coeficientes, X incógnitas, B términos independientes.'],
['Rouché-Frobenius',MB(R(TX('rg A = rg(A|B) = n ⇒ compatible determinado'))),'Si rangos iguales y menores que n: indeterminado. Si distintos: incompatible.'],
['Cramer',MB(R(SB(X,V('i')),O('='),FR(R(TX('det'),SB(V('A'),V('i'))),R(TX('det'),V('A'))))),'Solo si det(A)≠0.']],
vectores:[
['Módulo',MB(R(O('|'),V('u'),O('|'),O('='),SQ(R(PW(SB(V('u'),N(1)),N(2)),O('+'),PW(SB(V('u'),N(2)),N(2)),O('+'),PW(SB(V('u'),N(3)),N(2)))))),'Longitud del vector.'],
['Producto escalar',MB(R(V('u'),O('·'),V('v'),O('='),O('|'),V('u'),O('|'),O('|'),V('v'),O('|'),V('cos'),V('α'))),'Si vale 0, son perpendiculares.'],
['Producto vectorial',MB(R(O('|'),V('u'),O('×'),V('v'),O('|'),O('='),TX('área del paralelogramo'))),'El vector resultante es perpendicular a ambos.'],
['Producto mixto',MB(R(O('['),V('u'),O(','),V('v'),O(','),V('w'),O(']'),O('='),TX('det(u,v,w)'))),'Su valor absoluto es volumen del paralelepípedo.']],
'rectas-planos':[
['Recta paramétrica',MB(R(V('X'),O('='),V('P'),O('+'),V('λ'),V('u'))),'Punto P y vector director u.'],
['Plano punto-normal',MB(R(V('n'),O('·'),O('('),V('X'),O('−'),V('P'),O(')'),O('='),N(0))),'Todo vector del plano es perpendicular a n.'],
['Plano general',MB(R(V('A'),X,O('+'),V('B'),Y,O('+'),V('C'),V('z'),O('+'),V('D'),O('='),N(0))),'Vector normal n=(A,B,C).']],
distancias:[
['Punto a plano',MB(R(TX('d(P,π)='),FR(O('|'),R(V('A'),SB(X,N(0)),O('+'),V('B'),SB(Y,N(0)),O('+'),V('C'),SB(V('z'),N(0)),O('+'),V('D')),O('|')),SQ(R(PW(V('A'),N(2)),O('+'),PW(V('B'),N(2)),O('+'),PW(V('C'),N(2)))))),'Sustituye el punto en el plano y divide entre el módulo del normal.'],
['Área de triángulo',MB(R(V('A'),O('='),FR(N(1),N(2)),O('|'),V('AB'),O('×'),V('AC'),O('|'))),'Mitad del área del paralelogramo.'],
['Volumen de tetraedro',MB(R(V('V'),O('='),FR(N(1),N(6)),O('|'),TX('det(AB,AC,AD)'),O('|'))),'Sexta parte del paralelepípedo.']],
probabilidad:[
['Unión',MB(R(V('P'),O('('),V('A'),O('∪'),V('B'),O(')'),O('='),V('P'),O('('),V('A'),O(')'),O('+'),V('P'),O('('),V('B'),O(')'),O('−'),V('P'),O('('),V('A'),O('∩'),V('B'),O(')'))),'Resta la intersección para no contar dos veces.'],
['Condicionada',MB(R(V('P'),O('('),V('A'),O('|'),V('B'),O(')'),O('='),FR(R(V('P'),O('('),V('A'),O('∩'),V('B'),O(')')),R(V('P'),O('('),V('B'),O(')'))))),'Probabilidad de A sabiendo que ocurrió B.'],
['Bayes',MB(R(V('P'),O('('),SB(V('A'),V('i')),O('|'),V('B'),O(')'),O('='),FR(R(V('P'),O('('),V('B'),O('|'),SB(V('A'),V('i')),O(')'),V('P'),O('('),SB(V('A'),V('i')),O(')')),R(V('P'),O('('),V('B'),O(')'))))),'Denominador por probabilidad total.']],
binomial:[
['Probabilidad exacta',MB(R(V('P'),O('('),V('X'),O('='),V('k'),O(')'),O('='),TX('C(n,k)'),PW(V('p'),V('k')),PW(R(O('('),N(1),O('−'),V('p'),O(')')),R(V('n'),O('−'),V('k'))))),'k éxitos y n−k fracasos.'],
['Media y varianza',MB(R(V('μ'),O('='),V('n'),V('p'),TX(' '),PW(V('σ'),N(2)),O('='),V('n'),V('p'),O('('),N(1),O('−'),V('p'),O(')'))),'Centro y dispersión de la binomial.'],
['Al menos uno',MB(R(V('P'),O('('),V('X'),O('≥'),N(1),O(')'),O('='),N(1),O('−'),PW(R(O('('),N(1),O('−'),V('p'),O(')')),V('n')))),'Usa el complementario: ninguno.']],
normal:[
['Tipificación',MB(R(V('Z'),O('='),FR(R(X,O('−'),V('μ')),V('σ')))),'Convierte X~N(μ,σ) en Z~N(0,1).'],
['Intervalo',MB(R(V('P'),O('('),V('a'),O('&lt;'),X,O('&lt;'),V('b'),O(')'),O('='),V('Φ'),O('('),SB(V('z'),V('b')),O(')'),O('−'),V('Φ'),O('('),SB(V('z'),V('a')),O(')'))),'Área entre dos valores tipificados.'],
['Percentil',MB(R(X,O('='),V('μ'),O('+'),V('z'),V('σ'))),'Busca z en la tabla y vuelve a la escala original.']]});
Object.assign(THEORY_EXAMPLES,{
matrices:{title:'Inversa 2×2',steps:[MB(R(V('A'),O('='),MAT([[N(2),N(1)],[N(1),N(1)]]))),'det(A)=2·1−1·1=1, así que tiene inversa.'],result:MB(R(PW(V('A'),R(O('−'),N(1))),O('='),MAT([[N(1),R(O('−'),N(1))],[R(O('−'),N(1)),N(2)]])))},
determinantes:{title:'Rango rápido',steps:['Si todas las filas son múltiplos de la primera, solo hay una fila independiente.'],result:MB(R(TX('rg'),MAT([[N(1),N(2)],[N(2),N(4)],[N(3),N(6)]]),O('='),N(1)))},
sistemas:{title:'Clasificar antes de resolver',steps:['Compara rg(A) y rg(A|B).','Si coinciden con el número de incógnitas, solución única.'],result:MB(R(TX('rg A=rg(A|B)=n ⇒ SCD')))},
vectores:{title:'Módulo',steps:[MB(R(V('u'),O('='),O('('),N(2),O(','),O('−'),N(1),O(','),N(2),O(')')))],result:MB(R(O('|'),V('u'),O('|'),O('='),SQ(R(N(4),O('+'),N(1),O('+'),N(4))),O('='),N(3)))},
'rectas-planos':{title:'Plano con normal',steps:['Punto P(1,2,0), normal n=(2,−1,3).','2(x−1)−(y−2)+3z=0.'],result:MB(R(N(2),X,O('−'),Y,O('+'),N(3),V('z'),O('='),N(0)))},
distancias:{title:'Distancia punto-plano',steps:['Plano x+2y+2z−9=0 y punto origen.','|−9|/√(1+4+4)=9/3.'],result:MB(R(TX('d='),N(3),TX(' u')))},
probabilidad:{title:'Bayes en una frase',steps:['Numerador: casos favorables a la causa y al dato.','Denominador: todos los casos que producen el dato.'],result:MB(R(V('P'),O('('),TX('causa|dato'),O(')'),O('='),FR(TX('favorables'),TX('todos con el dato'))))},
binomial:{title:'Media binomial',steps:['n=20, p=0,3.','Media=20·0,3=6.'],result:MB(R(V('μ'),O('='),N(6)))},
normal:{title:'Tipificar',steps:['X~N(100,15), x=115.','z=(115−100)/15=1.'],result:MB(R(V('P'),O('('),X,O('&lt;'),N(115),O(')'),O('='),V('P'),O('('),V('Z'),O('&lt;'),N(1),O(')'),O('≈'),TX('0,8413')))}});
Object.assign(THEORY_CHECKS,{
matrices:{q:'Si AX=B, ¿por qué lado multiplicas por A⁻¹?',a:'Por la izquierda: X=A⁻¹B.'},
determinantes:{q:'¿Cuándo una matriz cuadrada no tiene inversa?',a:'Cuando su determinante vale 0.'},
sistemas:{q:'¿Qué significa rg(A)≠rg(A|B)?',a:'Sistema incompatible: no tiene solución.'},
vectores:{q:'¿Qué producto usas para comprobar perpendicularidad?',a:'El producto escalar: si vale 0, son perpendiculares.'},
'rectas-planos':{q:'¿Qué dos datos definen una recta?',a:'Un punto y un vector director.'},
distancias:{q:'¿Entre cuánto divides el producto mixto para el volumen de un tetraedro?',a:'Entre 6, tomando valor absoluto.'},
probabilidad:{q:'¿Qué invierte el teorema de Bayes?',a:'La condición: pasa de P(dato|causa) a P(causa|dato).'},
binomial:{q:'¿Cuándo usas el complementario?',a:'En “al menos uno”: 1−P(ninguno).'},
normal:{q:'¿Cómo se tipifica?',a:'z=(x−μ)/σ.'}});
EXERCISES.push(
{id:'m1',topic:'matrices',level:'Base',title:'Producto de matrices',prompt:'Calcula [[1,2],[0,1]]·[[3,0],[1,2]].',hint:'Filas por columnas.',solution:'[[5,4],[1,2]].'},
{id:'m2',topic:'matrices',level:'PAU',title:'Matriz inversa',prompt:'Calcula la inversa de [[2,1],[1,1]].',hint:'Determinante 1.',solution:'[[1,−1],[−1,2]].'},
{id:'m3',topic:'matrices',level:'Examen real',title:'Ecuación matricial',prompt:'Resuelve AX=B con A=[[1,1],[0,2]] y B=(3,4).',hint:'Segunda ecuación: 2y=4.',solution:'y=2, x=1.'},
{id:'dt1',topic:'determinantes',level:'Base',title:'Determinante 2×2',prompt:'Calcula det[[3,2],[1,4]].',hint:'ad−bc.',solution:'12−2=10.'},
{id:'dt2',topic:'determinantes',level:'PAU',title:'Rango',prompt:'Halla el rango de [[1,2],[2,4],[3,6]].',hint:'Todas las filas son múltiplos.',solution:'Rango 1.'},
{id:'dt3',topic:'determinantes',level:'Examen real',title:'Determinante con parámetro',prompt:'¿Para qué a es singular [[a,1],[2,a]]?',hint:'Iguala el determinante a cero.',solution:'a²−2=0 ⇒ a=±√2.'},
{id:'s1',topic:'sistemas',level:'Base',title:'Sistema 2×2',prompt:'Resuelve x+y=5, x−y=1.',hint:'Suma las ecuaciones.',solution:'x=3, y=2.'},
{id:'s2',topic:'sistemas',level:'PAU',title:'Discusión con parámetro',prompt:'Discute x+y=2, ax+y=1 según a.',hint:'Si a=1, rectas paralelas distintas.',solution:'a=1 incompatible; a≠1 compatible determinado.'},
{id:'s3',topic:'sistemas',level:'Examen real',title:'Sistema 3×3',prompt:'Resuelve x+y+z=6, x−y=0, z=2.',hint:'x=y y z=2.',solution:'x=2, y=2, z=2.'},
{id:'v1',topic:'vectores',level:'Base',title:'Módulo',prompt:'Calcula |(2,−1,2)|.',hint:'Raíz de suma de cuadrados.',solution:'3.'},
{id:'v2',topic:'vectores',level:'PAU',title:'Ángulo entre vectores',prompt:'Ángulo entre (1,0,0) y (1,1,0).',hint:'Coseno = escalar/(módulos).',solution:'45°.'},
{id:'v3',topic:'vectores',level:'Examen real',title:'Producto vectorial',prompt:'Calcula (1,2,0)×(0,1,3).',hint:'Determinante con i,j,k.',solution:'(6,−3,1).'},
{id:'g1',topic:'rectas-planos',level:'Base',title:'Recta paramétrica',prompt:'Recta por (1,0,2) con dirección (2,−1,3).',hint:'Punto + λ director.',solution:'x=1+2λ, y=−λ, z=2+3λ.'},
{id:'g2',topic:'rectas-planos',level:'PAU',title:'Ecuación del plano',prompt:'Plano por (1,2,0) con normal (2,−1,3).',hint:'n·(X−P)=0.',solution:'2x−y+3z=0.'},
{id:'g3',topic:'rectas-planos',level:'Examen real',title:'Intersección recta-plano',prompt:'Recta x=t,y=1+t,z=2−t con plano x+y+z=6.',hint:'Sustituye en el plano.',solution:'t=3; punto (3,4,−1).'},
{id:'di1',topic:'distancias',level:'Base',title:'Punto a plano',prompt:'Distancia del origen a x+2y+2z−9=0.',hint:'|−9|/3.',solution:'3 u.'},
{id:'di2',topic:'distancias',level:'PAU',title:'Área de triángulo',prompt:'AB=(2,0,0), AC=(0,3,0). Calcula el área.',hint:'Mitad del módulo vectorial.',solution:'3 u².'},
{id:'di3',topic:'distancias',level:'Examen real',title:'Volumen de tetraedro',prompt:'Aristas (2,0,0),(0,3,0),(0,0,4). Volumen.',hint:'|det|/6.',solution:'4 u³.'},
{id:'p1',topic:'probabilidad',level:'Base',title:'Unión de sucesos',prompt:'P(A)=0,5, P(B)=0,3, P(A∩B)=0,1. Calcula P(A∪B).',hint:'Suma y resta intersección.',solution:'0,7.'},
{id:'p2',topic:'probabilidad',level:'PAU',title:'Bayes médico',prompt:'Prevalencia 1%, sensibilidad 99%, falsos positivos 5%. P(enfermo|positivo).',hint:'0,0099/(0,0099+0,0495).',solution:'≈0,167.'},
{id:'p3',topic:'probabilidad',level:'Examen real',title:'Probabilidad total',prompt:'Urna A (60%): 30% rojas. Urna B (40%): 50% rojas. P(roja).',hint:'0,6·0,3+0,4·0,5.',solution:'0,38.'},
{id:'b1',topic:'binomial',level:'Base',title:'Exactamente k éxitos',prompt:'X~B(10;0,5). Calcula P(X=5).',hint:'C(10,5)/2¹⁰.',solution:'252/1024≈0,246.'},
{id:'b2',topic:'binomial',level:'PAU',title:'Media y varianza',prompt:'X~B(20;0,3). Media y varianza.',hint:'np y np(1−p).',solution:'Media 6; varianza 4,2.'},
{id:'b3',topic:'binomial',level:'Examen real',title:'Al menos un éxito',prompt:'5 pruebas con p=0,2. P(al menos un éxito).',hint:'1−0,8⁵.',solution:'≈0,672.'},
{id:'n1',topic:'normal',level:'Base',title:'Tabla normal',prompt:'Calcula P(Z<1,5).',hint:'Busca 1,5 en la tabla.',solution:'≈0,9332.'},
{id:'n2',topic:'normal',level:'PAU',title:'Tipificar',prompt:'X~N(100,15). Calcula P(X<115).',hint:'z=1.',solution:'≈0,8413.'},
{id:'n3',topic:'normal',level:'Examen real',title:'Percentil 90',prompt:'X~N(50,10). Halla el percentil 90.',hint:'z≈1,28.',solution:'x≈62,8.'});

// Física PAU Andalucía: bloques A-D.
const SUBJECTS=[{id:'matematicas',title:'Matemáticas II',symbol:'∑',desc:'Verde · Análisis, Álgebra, Geometría y Probabilidad',color:'#0f766e'},{id:'fisica',title:'Física',symbol:'λ',desc:'Violeta · Gravitatorio, Electromagnetismo, Ondas y Moderna',color:'#6d28d9'}];
BLOCKS.forEach(b=>b.subject='matematicas');
BLOCKS.push(
{id:'gravitatorio',subject:'fisica',title:'A · Campo gravitatorio',desc:'Gravitación, satélites, Kepler, dinámica y energía.',weight:'1 ejercicio · 2,5 puntos'},
{id:'electromagnetico',subject:'fisica',title:'B · Campo electromagnético',desc:'Campo eléctrico, magnetismo e inducción.',weight:'1 ejercicio · 2,5 puntos'},
{id:'ondas',subject:'fisica',title:'C · Vibraciones y ondas',desc:'MAS, ondas, sonido y óptica geométrica.',weight:'1 ejercicio · 2,5 puntos'},
{id:'moderna',subject:'fisica',title:'D · Física moderna',desc:'Cuántica, nuclear, partículas y relatividad.',weight:'1 ejercicio · 2,5 puntos'});
TOPICS.push(
{id:'gravitacion',block:'gravitatorio',num:'A1',title:'Gravitación y campo',desc:'Ley de Newton, campo, potencial y energía potencial.',idea:'El campo g es fuerza por unidad de masa; el potencial, energía por unidad de masa.',method:['Dibuja masas y vectores antes de calcular módulos.','Usa superposición vectorial para el campo.','Recuerda el signo negativo de energía y potencial gravitatorios.','Trabajo del campo = −ΔEp.'],errors:['Olvidar el signo negativo de Ep.','Sumar campos como escalares cuando tienen direcciones distintas.','Confundir g con fuerza.']},
{id:'satelites',block:'gravitatorio',num:'A2',title:'Satélites y Kepler',desc:'Órbitas circulares, escape, geoestacionario y momento angular.',idea:'En órbita circular, la gravedad actúa como fuerza centrípeta.',method:['Iguala GMm/r² = mv²/r para deducir v orbital.','Energía total orbital = −GMm/(2r).','Escape: energía total final cero.','Kepler: T² proporcional a r³.'],errors:['Usar altura en vez de radio orbital.','Olvidar sumar radio terrestre.','Dar velocidad de escape sin deducirla si la piden.']},
{id:'dinamica-energia',block:'gravitatorio',num:'A3',title:'Dinámica, trabajo y energía',desc:'Newton, rozamiento, plano inclinado, trabajo y conservación.',idea:'Primero diagrama de fuerzas; después Newton o energía según el problema.',method:['Elige ejes y descompone peso en plano inclinado.','Rozamiento cinético = μN, opuesto al movimiento.','Trabajo = F·d·cosα.','Si hay rozamiento, energía mecánica no se conserva.'],errors:['Poner rozamiento a favor del movimiento.','Usar masa en vez de peso.','Olvidar unidades y vectores.']},
{id:'electrico',block:'electromagnetico',num:'B1',title:'Campo eléctrico',desc:'Coulomb, campo, potencial y trabajo eléctrico.',idea:'El campo E es fuerza por unidad de carga; el potencial, energía por unidad de carga.',method:['Dibuja signos y direcciones.','Superposición vectorial para E; escalar para V.','Trabajo del campo = q(VA−VB).','Movimiento de carga: usa energía si no piden trayectoria.'],errors:['Confundir campo y potencial.','Olvidar signo de la carga.','Sumar campos como escalares.']},
{id:'magnetico',block:'electromagnetico',num:'B2',title:'Campo magnético',desc:'Lorentz, conductores, trayectorias circulares y fuerzas entre hilos.',idea:'La fuerza magnética es perpendicular a velocidad y campo: no realiza trabajo.',method:['Usa F=qv×B y regla de la mano derecha.','Si v⊥B, trayectoria circular de radio mv/(|q|B).','En un hilo, F=IL×B.','Comprueba dirección con vectores.'],errors:['Olvidar sinθ.','Decir que B aumenta la rapidez.','Confundir sentido según signo de q.']},
{id:'induccion',block:'electromagnetico',num:'B3',title:'Inducción electromagnética',desc:'Flujo, Faraday, Lenz, generadores y transformadores.',idea:'Solo hay fem inducida si cambia el flujo magnético.',method:['Calcula Φ=BA cosθ.','Faraday: ε=−NΔΦ/Δt.','Lenz: la corriente inducida se opone al cambio.','Transformador ideal: Vs/Vp=Ns/Np.'],errors:['Usar B constante como si indujera.','Olvidar N espiras.','Confundir flujo con campo.']},
{id:'mas',block:'ondas',num:'C1',title:'Movimiento armónico simple',desc:'Ecuación, velocidad, aceleración, energía y péndulo/muelle.',idea:'En MAS la aceleración es proporcional y opuesta al desplazamiento: a=−ω²x.',method:['Identifica A, ω, periodo y fase.','Deriva x(t) para v y a.','Energía total = ½kA² en muelle.','Periodo muelle 2π√(m/k); péndulo 2π√(L/g).'],errors:['Confundir frecuencia y frecuencia angular.','Usar grados en la fase sin convertir.','Olvidar que vmax=Aω.']},
{id:'ondas-sonido',block:'ondas',num:'C2',title:'Ondas y sonido',desc:'Ecuación de onda, magnitudes, intensidad y efecto Doppler.',idea:'La onda transporta energía, no materia.',method:['Relaciona v=λf y ω=2πf, k=2π/λ.','Lee amplitud, periodo y longitud de onda de la ecuación.','Intensidad cae con 1/r².','Doppler: acercamiento sube frecuencia percibida.'],errors:['Confundir periodo y frecuencia.','Olvidar unidades de k y ω.','Aplicar Doppler al revés.']},
{id:'optica',block:'ondas',num:'C3',title:'Óptica geométrica',desc:'Reflexión, refracción, Snell, lentes y espejos.',idea:'La luz cambia de velocidad al cambiar de medio; la frecuencia no cambia.',method:['Dibuja rayos y normales.','Snell: n1 senθ1=n2 senθ2.','Ángulo límite al pasar a medio menos refringente.','Lentes: 1/f=1/s+1/s′ con convenio de signos.'],errors:['Medir ángulos desde la superficie en vez de la normal.','Confundir imagen real/virtual.','Olvidar convenio de signos.']},
{id:'cuantica',block:'moderna',num:'D1',title:'Física cuántica',desc:'Fotones, efecto fotoeléctrico, De Broglie e incertidumbre.',idea:'La luz intercambia energía en fotones E=hf; la materia también tiene onda asociada.',method:['Calcula energía del fotón con h y f o λ.','Fotoeléctrico: hf=W+Kmax.','De Broglie: λ=h/(mv).','Incertidumbre: ΔxΔp≥ħ/2.'],errors:['Usar λ en nm sin pasar a metros.','Confundir trabajo de extracción con energía cinética.','Aplicar De Broglie a fotones con masa.']},
{id:'nuclear',block:'moderna',num:'D2',title:'Física nuclear',desc:'Radiactividad, vida media, actividad y energía de enlace.',idea:'La desintegración es exponencial: cada periodo de semidesintegración queda la mitad.',method:['Usa N=N0(1/2)^(t/T1/2).','Actividad A=λN.','Energía de enlace desde defecto de masa ΔE=Δmc².','Conserva A y Z en reacciones nucleares.'],errors:['Confundir vida media con semidesintegración.','Olvidar convertir eV/MeV.','No conservar número másico y atómico.']},
{id:'relatividad-particulas',block:'moderna',num:'D3',title:'Relatividad y partículas',desc:'Relatividad especial, modelo estándar e interacciones.',idea:'c es límite universal; a velocidades relativistas tiempo y longitud dependen del observador.',method:['Calcula γ=1/√(1−v²/c²).','Dilatación: Δt=γΔt0.','Contracción: L=L0/γ.','Relaciona partículas con interacciones: fotón, gluón, W/Z, Higgs.'],errors:['Aplicar relatividad a velocidades cotidianas sin estimar γ.','Confundir tiempo propio y medido.','Mezclar masa y energía sin c².']});
Object.assign(FORMULA_CARDS,{
gravitacion:[['Ley de gravitación',MB(R(V('F'),O('='),V('G'),FR(R(SB(V('m'),N(1)),SB(V('m'),N(2))),PW(V('r'),N(2))))),'Fuerza atractiva entre masas.'],['Campo gravitatorio',MB(R(V('g'),O('='),FR(R(V('G'),V('M')),PW(V('r'),N(2))))),'Módulo del campo creado por M.'],['Energía potencial',MB(R(SB(V('E'),V('p')),O('='),O('−'),V('G'),FR(R(V('M'),V('m')),V('r')))),'Negativa; cero en el infinito.']],
satelites:[['Velocidad orbital',MB(R(V('v'),O('='),SQ(FR(R(V('G'),V('M')),V('r'))))),'Se deduce igualando gravedad y centrípeta.'],['Velocidad de escape',MB(R(SB(V('v'),V('e')),O('='),SQ(FR(R(N(2),V('G'),V('M')),V('r'))))),'Energía total cero al llegar al infinito.'],['Kepler',MB(R(FR(PW(V('T'),N(2)),PW(V('r'),N(3))),O('='),TX('constante'))),'Periodos y radios orbitales.']],
'dinamica-energia':[['Newton',MB(R(TX('ΣF'),O('='),V('m'),V('a'))),'Resultante de fuerzas.'],['Rozamiento',MB(R(SB(V('F'),V('r')),O('='),V('μ'),V('N'))),'Opuesto al deslizamiento.'],['Trabajo',MB(R(V('W'),O('='),V('F'),V('d'),V('cos'),V('α'))),'Solo trabaja la componente en la dirección del desplazamiento.']],
electrico:[['Coulomb',MB(R(V('F'),O('='),V('K'),FR(R(SB(V('q'),N(1)),SB(V('q'),N(2))),PW(V('r'),N(2))))),'Fuerza entre cargas puntuales.'],['Campo eléctrico',MB(R(V('E'),O('='),V('K'),FR(V('Q'),PW(V('r'),N(2))))),'Módulo; dirección según signo de Q.'],['Potencial',MB(R(V('V'),O('='),V('K'),FR(V('Q'),V('r')))),'Magnitud escalar con signo.']],
magnetico:[['Lorentz',MB(R(V('F'),O('='),V('q'),V('v'),O('×'),V('B'))),'Perpendicular a v y B.'],['Radio de giro',MB(R(V('r'),O('='),FR(R(V('m'),V('v')),R(O('|'),V('q'),O('|'),V('B'))))),'Si la velocidad es perpendicular a B.'],['Fuerza sobre hilo',MB(R(V('F'),O('='),V('I'),V('L'),O('×'),V('B'))),'Conductor rectilíneo en campo uniforme.']],
induccion:[['Flujo magnético',MB(R(V('Φ'),O('='),V('B'),V('A'),V('cos'),V('θ'))),'θ entre B y la normal a la superficie.'],['Faraday-Lenz',MB(R(V('ε'),O('='),O('−'),V('N'),FR(R(V('Δ'),V('Φ')),R(V('Δ'),V('t'))))),'El signo expresa la oposición de Lenz.'],['Transformador',MB(R(FR(SB(V('V'),V('s')),SB(V('V'),V('p'))),O('='),FR(SB(V('N'),V('s')),SB(V('N'),V('p'))))),'Transformador ideal.']],
mas:[['Ecuación MAS',MB(R(X,O('='),V('A'),V('sen'),O('('),V('ω'),V('t'),O('+'),V('φ'),O(')'))),'Posición en función del tiempo.'],['Periodo muelle',MB(R(V('T'),O('='),N(2),V('π'),SQ(FR(V('m'),V('k'))))),'Depende de masa y constante elástica.'],['Energía MAS',MB(R(V('E'),O('='),FR(N(1),N(2)),V('k'),PW(V('A'),N(2)))),'Energía mecánica total del oscilador.']],
'ondas-sonido':[['Velocidad de onda',MB(R(V('v'),O('='),V('λ'),V('f'))),'Longitud de onda por frecuencia.'],['Número de onda',MB(R(V('k'),O('='),FR(R(N(2),V('π')),V('λ')))),'Aparece en y(x,t).'],['Intensidad',MB(R(V('I'),O('='),FR(V('P'),R(N(4),V('π'),PW(V('r'),N(2)))))),'Potencia repartida en una esfera.']],
optica:[['Snell',MB(R(SB(V('n'),N(1)),V('sen'),SB(V('θ'),N(1)),O('='),SB(V('n'),N(2)),V('sen'),SB(V('θ'),N(2)))),'Ángulos medidos desde la normal.'],['Índice de refracción',MB(R(V('n'),O('='),FR(V('c'),V('v')))),'Cuanto mayor n, menor velocidad en el medio.'],['Lentes',MB(R(FR(N(1),V('f')),O('='),FR(N(1),V('s')),O('+'),FR(N(1),PW(V('s'),O('′'))))),'Ecuación de lentes delgadas.']],
cuantica:[['Fotón',MB(R(V('E'),O('='),V('h'),V('f'),O('='),V('h'),FR(V('c'),V('λ')))),'Energía de un fotón.'],['Fotoeléctrico',MB(R(V('h'),V('f'),O('='),V('W'),O('+'),SB(V('K'),TX('max')))),'Trabajo de extracción más energía cinética máxima.'],['De Broglie',MB(R(V('λ'),O('='),FR(V('h'),R(V('m'),V('v'))))),'Longitud de onda asociada a una partícula.']],
nuclear:[['Desintegración',MB(R(V('N'),O('='),SB(V('N'),N(0)),PW(R(O('('),FR(N(1),N(2)),O(')')),FR(V('t'),SB(V('T'),TX('1/2')))))),'Queda la mitad cada semidesintegración.'],['Actividad',MB(R(V('A'),O('='),V('λ'),V('N'))),'Desintegraciones por segundo.'],['Energía de enlace',MB(R(V('Δ'),V('E'),O('='),V('Δ'),V('m'),PW(V('c'),N(2)))),'Defecto de masa convertido en energía.']],
'relatividad-particulas':[['Factor gamma',MB(R(V('γ'),O('='),FR(N(1),SQ(R(N(1),O('−'),FR(PW(V('v'),N(2)),PW(V('c'),N(2)))))))),'Crece al acercarse v a c.'],['Dilatación temporal',MB(R(V('Δ'),V('t'),O('='),V('γ'),V('Δ'),SB(V('t'),N(0)))),'El reloj en movimiento se mide más lento.'],['Contracción',MB(R(V('L'),O('='),FR(SB(V('L'),N(0)),V('γ')))),'Longitud en la dirección del movimiento.']]});
Object.assign(THEORY_EXAMPLES,{
gravitacion:{title:'g a doble radio',steps:['g∝1/r².','Si r se duplica, g se divide entre 4.'],result:MB(R(V('g'),O('='),FR(N(1),N(4)),SB(V('g'),N(0))))},
satelites:{title:'Deducir v orbital',steps:['GMm/r²=mv²/r.','Cancela m y despeja v.'],result:MB(R(V('v'),O('='),SQ(FR(R(V('G'),V('M')),V('r')))))},
'dinamica-energia':{title:'Rozamiento',steps:['m=2 kg, μ=0,2, F=10 N.','Fr=0,2·2·9,8=3,92 N.'],result:MB(R(V('a'),O('='),FR(R(N(10),O('−'),TX('3,92')),N(2)),O('='),TX('3,04 m/s²')))},
electrico:{title:'Coulomb',steps:['q1=q2=1 μC, r=0,10 m.','F=9·10⁹·10⁻¹²/0,01.'],result:MB(R(V('F'),O('='),TX('0,9 N')))},
magnetico:{title:'Radio de giro',steps:['Iguala Lorentz y centrípeta.','|q|vB=mv²/r.'],result:MB(R(V('r'),O('='),FR(R(V('m'),V('v')),R(O('|'),V('q'),O('|'),V('B')))))},
induccion:{title:'Fem inducida',steps:['Si Φ pasa de 0,20 a 0,05 Wb en 0,5 s con N=10.','ε=−10·(−0,15)/0,5.'],result:MB(R(V('ε'),O('='),N(3),TX(' V')))},
mas:{title:'Periodo de muelle',steps:['m=0,5 kg, k=200 N/m.','T=2π√(0,5/200).'],result:MB(R(V('T'),O('≈'),TX('0,31 s')))},
'ondas-sonido':{title:'Longitud de onda',steps:['v=340 m/s, f=170 Hz.','λ=v/f.'],result:MB(R(V('λ'),O('='),N(2),TX(' m')))},
optica:{title:'Snell',steps:['Aire a agua: senθ2=sen30°/1,33.','θ2≈22°.'],result:MB(R(SB(V('θ'),N(2)),O('≈'),N(22),O('°')))},
cuantica:{title:'Energía de fotón',steps:['λ=500 nm.','E=hc/λ.'],result:MB(R(V('E'),O('≈'),TX('3,98·10⁻¹⁹ J')))},
nuclear:{title:'Semidesintegración',steps:['Tras 3 periodos queda (1/2)³.'],result:MB(R(V('N'),O('='),FR(SB(V('N'),N(0)),N(8))))},
'relatividad-particulas':{title:'Gamma',steps:['v=0,8c.','γ=1/√(1−0,64)=1/0,6.'],result:MB(R(V('γ'),O('≈'),TX('1,67')))}});
Object.assign(THEORY_CHECKS,{
gravitacion:{q:'¿Por qué Ep gravitatoria es negativa?',a:'Porque se toma cero en el infinito y hay que aportar energía para separar las masas.'},
satelites:{q:'¿Qué fuerza hace de centrípeta en órbita?',a:'La fuerza gravitatoria.'},
'dinamica-energia':{q:'¿Cuándo se conserva la energía mecánica?',a:'Cuando solo realizan trabajo fuerzas conservativas.'},
electrico:{q:'¿E es vector o escalar? ¿Y V?',a:'E es vector; V es escalar.'},
magnetico:{q:'¿La fuerza magnética cambia la rapidez?',a:'No, cambia la dirección; no realiza trabajo.'},
induccion:{q:'¿Qué debe cambiar para inducir fem?',a:'El flujo magnético.'},
mas:{q:'¿Dónde es máxima la velocidad en MAS?',a:'En la posición de equilibrio.'},
'ondas-sonido':{q:'¿Qué transporta una onda?',a:'Energía y cantidad de movimiento, no materia neta.'},
optica:{q:'¿Qué magnitud no cambia al refractarse?',a:'La frecuencia.'},
cuantica:{q:'¿Qué ocurre si hf<W en fotoeléctrico?',a:'No hay emisión, aunque aumente la intensidad.'},
nuclear:{q:'¿Qué queda tras dos semidesintegraciones?',a:'La cuarta parte inicial.'},
'relatividad-particulas':{q:'¿Qué partícula media la interacción electromagnética?',a:'El fotón.'}});
EXERCISES.push(
{id:'fg1',topic:'gravitacion',level:'Base',title:'Campo a doble distancia',prompt:'Si g0=9,8 m/s² en la superficie, calcula g a r=2R.',hint:'g∝1/r².',solution:'g=9,8/4=2,45 m/s².'},
{id:'fg2',topic:'gravitacion',level:'PAU',title:'Trabajo gravitatorio',prompt:'Explica el signo de Ep y qué ocurre al alejar una masa.',hint:'Cero en infinito.',solution:'Ep es negativa y aumenta hacia cero al alejarla.'},
{id:'fg3',topic:'gravitacion',level:'Examen real',title:'Superposición de campo',prompt:'Dos masas iguales en lados opuestos de un punto: ¿campo total?',hint:'Vectores opuestos.',solution:'Se cancelan si distancias iguales: g=0.'},
{id:'fs1',topic:'satelites',level:'Base',title:'Kepler',prompt:'Si el radio orbital se multiplica por 4, ¿cómo cambia T?',hint:'T²∝r³.',solution:'T se multiplica por 8.'},
{id:'fs2',topic:'satelites',level:'PAU',title:'Velocidad orbital',prompt:'Deduce v orbital circular.',hint:'Gravedad = centrípeta.',solution:'v=√(GM/r).'},
{id:'fs3',topic:'satelites',level:'Examen real',title:'Escape',prompt:'Relaciona velocidad de escape y orbital a igual r.',hint:'Compara fórmulas.',solution:'ve=√2·vorb.'},
{id:'fd1',topic:'dinamica-energia',level:'Base',title:'Rozamiento',prompt:'Bloque 2 kg, μ=0,2, F=10 N horizontal. Aceleración.',hint:'Fr=3,92 N.',solution:'a=3,04 m/s².'},
{id:'fd2',topic:'dinamica-energia',level:'PAU',title:'Plano inclinado',prompt:'Componente del peso paralela en plano de 30°.',hint:'mg sen30°.',solution:'0,5mg.'},
{id:'fd3',topic:'dinamica-energia',level:'Examen real',title:'Trabajo',prompt:'F=20 N, d=5 m, α=60°. Trabajo.',hint:'Fd cosα.',solution:'50 J.'},
{id:'fe1',topic:'electrico',level:'Base',title:'Coulomb',prompt:'Dos cargas de 1 μC a 0,10 m. Fuerza.',hint:'K=9·10⁹.',solution:'0,9 N.'},
{id:'fe2',topic:'electrico',level:'PAU',title:'Potencial',prompt:'Potencial de Q=2 μC a 0,5 m.',hint:'V=KQ/r.',solution:'36000 V.'},
{id:'fe3',topic:'electrico',level:'Examen real',title:'Trabajo eléctrico',prompt:'q=3 μC pasa de VA=100 V a VB=40 V. Trabajo del campo.',hint:'q(VA−VB).',solution:'1,8·10⁻⁴ J.'},
{id:'fm1',topic:'magnetico',level:'Base',title:'Lorentz',prompt:'q=2 μC, v=3·10⁵ m/s, B=0,5 T perpendicular. Fuerza.',hint:'F=qvB.',solution:'0,3 N.'},
{id:'fm2',topic:'magnetico',level:'PAU',title:'Radio de giro',prompt:'Deduce r de una carga en B uniforme perpendicular.',hint:'qvB=mv²/r.',solution:'r=mv/(|q|B).'},
{id:'fm3',topic:'magnetico',level:'Examen real',title:'Fuerza sobre hilo',prompt:'I=2 A, L=0,5 m, B=0,4 T perpendicular. Fuerza.',hint:'F=ILB.',solution:'0,4 N.'},
{id:'fi1',topic:'induccion',level:'Base',title:'Flujo',prompt:'B=0,5 T, A=0,2 m², θ=0°. Flujo.',hint:'Φ=BA.',solution:'0,1 Wb.'},
{id:'fi2',topic:'induccion',level:'PAU',title:'Faraday',prompt:'N=10, ΔΦ=−0,15 Wb, Δt=0,5 s. Fem.',hint:'−NΔΦ/Δt.',solution:'3 V.'},
{id:'fi3',topic:'induccion',level:'Examen real',title:'Transformador',prompt:'Vp=230 V, Np=1000, Ns=100. Vs.',hint:'Vs/Vp=Ns/Np.',solution:'23 V.'},
{id:'fo1',topic:'mas',level:'Base',title:'Periodo muelle',prompt:'m=0,5 kg, k=200 N/m. Periodo.',hint:'2π√(m/k).',solution:'≈0,31 s.'},
{id:'fo2',topic:'mas',level:'PAU',title:'Velocidad máxima',prompt:'A=0,10 m, ω=20 rad/s. vmax.',hint:'Aω.',solution:'2 m/s.'},
{id:'fo3',topic:'mas',level:'Examen real',title:'Energía MAS',prompt:'k=100 N/m, A=0,2 m. Energía total.',hint:'½kA².',solution:'2 J.'},
{id:'fw1',topic:'ondas-sonido',level:'Base',title:'Longitud de onda',prompt:'v=340 m/s, f=170 Hz. λ.',hint:'v/f.',solution:'2 m.'},
{id:'fw2',topic:'ondas-sonido',level:'PAU',title:'Ecuación de onda',prompt:'En y=0,2 sen(10πt−2πx), halla A, f y λ.',hint:'ω=10π, k=2π.',solution:'A=0,2 m; f=5 Hz; λ=1 m.'},
{id:'fw3',topic:'ondas-sonido',level:'Examen real',title:'Intensidad',prompt:'Si la distancia se duplica, ¿cómo cambia I?',hint:'I∝1/r².',solution:'Se divide entre 4.'},
{id:'op1',topic:'optica',level:'Base',title:'Snell',prompt:'Aire→agua n=1,33, θ1=30°. θ2.',hint:'senθ2=0,5/1,33.',solution:'≈22°.'},
{id:'op2',topic:'optica',level:'PAU',title:'Ángulo límite',prompt:'Agua n=1,33 a aire. Ángulo límite.',hint:'senθL=1/1,33.',solution:'≈48,8°.'},
{id:'op3',topic:'optica',level:'Examen real',title:'Lente',prompt:'f=10 cm, s=30 cm. Posición imagen.',hint:'1/s′=1/f−1/s.',solution:'s′=15 cm.'},
{id:'cq1',topic:'cuantica',level:'Base',title:'Fotón',prompt:'Energía de fotón λ=500 nm.',hint:'E=hc/λ.',solution:'≈3,98·10⁻¹⁹ J.'},
{id:'cq2',topic:'cuantica',level:'PAU',title:'Fotoeléctrico',prompt:'hf=5 eV, W=2 eV. Kmax.',hint:'hf−W.',solution:'3 eV.'},
{id:'cq3',topic:'cuantica',level:'Examen real',title:'De Broglie',prompt:'λ de electrón con p=1,0·10⁻²⁴ kg·m/s.',hint:'h/p.',solution:'≈6,63·10⁻¹⁰ m.'},
{id:'nu1',topic:'nuclear',level:'Base',title:'Semidesintegración',prompt:'Tras 3 periodos, fracción restante.',hint:'(1/2)³.',solution:'1/8.'},
{id:'nu2',topic:'nuclear',level:'PAU',title:'Actividad',prompt:'λ=0,01 s⁻¹, N=10⁶. Actividad.',hint:'A=λN.',solution:'10⁴ Bq.'},
{id:'nu3',topic:'nuclear',level:'Examen real',title:'Defecto de masa',prompt:'Δm=0,001 u. Energía aproximada en MeV.',hint:'1 u≈931,5 MeV/c².',solution:'≈0,93 MeV.'},
{id:'rp1',topic:'relatividad-particulas',level:'Base',title:'Gamma',prompt:'Calcula γ para v=0,8c.',hint:'1/√(1−0,64).',solution:'≈1,67.'},
{id:'rp2',topic:'relatividad-particulas',level:'PAU',title:'Dilatación',prompt:'Δt0=1 año, γ=1,67. Δt medido.',hint:'γΔt0.',solution:'1,67 años.'},
{id:'rp3',topic:'relatividad-particulas',level:'Examen real',title:'Interacciones',prompt:'¿Qué bosón media la interacción fuerte?',hint:'Modelo estándar.',solution:'El gluón.'});

EXERCISES.push(...REAL_EXAMS.filter(exercise=>exercise.needsReview===false).map(exercise=>({
  ...exercise,
  imported:true,
  title:`Ejercicio ${exercise.exerciseNumber}${exercise.part?` ${exercise.part})`:''}`,
  prompt:exercise.statement,
  solution:[...exercise.solutionSteps,exercise.finalAnswer].join('\n'),
})));

// Local progress and view state.
const KEY='pau-analisis-v1';
const THEME_KEY='pau-theme-v1';
const DEFAULT_STATE={view:'inicio',subject:'matematicas',block:'analisis',topic:'derivadas',level:'Todos',origin:'Todos',practiceMode:'tema',examChoice:'',examSelected:[],examSession:null,exercise:null,read:{},results:{},showHint:false,showSolution:false,showCheck:false,formulaGroup:'Todas'};
const VALID_VIEWS=['inicio','teoria','ejercicios','repaso','progreso','cargar-examenes'];
let state=load();
let theme=loadTheme();
let lastView=state.view;
let lastRenderedView=state.view;
let lastRenderedSubject=state.subject;
let lastRenderedBlock=state.block;
let lastRenderedTopic=state.topic;
const viewHistory=[];
let importStatusMessage='';
let localExams=[];
let localExamError='';
let examImportState={busy:false,message:'',error:false};
let localExamDeleting=false;
let selectedLocalExam='';
let selectedLocalExercise='';
let previewRequest=0;
function isRecord(value){return value!==null&&typeof value==='object'&&!Array.isArray(value)}
function normalizeExamState(saved){const session=saved.examSession;return{...saved,origin:['Todos','App','Examen real'].includes(saved.origin)?saved.origin:'Todos',practiceMode:['tema','mezclados','examen'].includes(saved.practiceMode)?saved.practiceMode:'tema',examChoice:typeof saved.examChoice==='string'?saved.examChoice:'',examSelected:Array.isArray(saved.examSelected)?saved.examSelected.filter(id=>typeof id==='string'):[],examSession:isRecord(session)&&Array.isArray(session.ids)&&session.ids.length&&session.ids.every(id=>typeof id==='string')&&Number.isFinite(session.deadline)&&Number.isInteger(session.index)&&typeof session.finished==='boolean'&&SUBJECTS.some(subject=>subject.id===session.subject)&&Number.isInteger(session.year)&&['ordinaria','extraordinaria'].includes(session.session)?session:null}}
function loadTheme(){try{const saved=localStorage.getItem(THEME_KEY);return saved==='light'||saved==='dark'?saved:'system'}catch(error){console.error('No se pudo leer el modo de color:',error);return'system'}}
function resolvedTheme(){return theme==='system'?(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):theme}
function toggleTheme(){const next=resolvedTheme()==='dark'?'light':'dark';try{localStorage.setItem(THEME_KEY,next);theme=next;render()}catch(error){console.error('No se pudo guardar el modo de color:',error)}}
function load(){try{const stored=JSON.parse(localStorage.getItem(KEY));if(!isRecord(stored))return{...DEFAULT_STATE};return normalizeExamState({...DEFAULT_STATE,...stored,read:isRecord(stored.read)?stored.read:{},results:isRecord(stored.results)?stored.results:{}})}catch(e){return{...DEFAULT_STATE}}}
function save(){if(state.view!==lastView){viewHistory.push(lastView);lastView=state.view}localStorage.setItem(KEY,JSON.stringify(state));render()}
function goBack(){if(viewHistory.length)state.view=viewHistory.pop();else state.view='inicio';lastView=state.view;save()}
function normalizeImportedProgress(imported){if(!isRecord(imported)||!isRecord(imported.read)||!isRecord(imported.results))throw new Error('El archivo no contiene un progreso PAU válido.');const subject=SUBJECTS.some(item=>item.id===imported.subject)?imported.subject:DEFAULT_STATE.subject;const block=BLOCKS.find(item=>item.id===imported.block&&item.subject===subject)||BLOCKS.find(item=>item.subject===subject);const blockTopicsList=TOPICS.filter(item=>item.block===block.id);return normalizeExamState({...DEFAULT_STATE,...imported,view:VALID_VIEWS.includes(imported.view)?imported.view:DEFAULT_STATE.view,subject,block:block.id,topic:blockTopicsList.some(item=>item.id===imported.topic)?imported.topic:blockTopicsList[0].id,level:['Todos','Base','PAU','Examen real'].includes(imported.level)?imported.level:DEFAULT_STATE.level,read:{...imported.read},results:{...imported.results}})}
function esc(s){return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
function escAttr(s){return esc(s).replaceAll('"','&quot;').replaceAll("'","&#39;")}
function renderExamText(value){const text=String(value);if(typeof DOMParser==='undefined')return esc(text);const allowed=new Set(['math','mrow','mi','mn','mo','msup','msub','msubsup','mfrac','msqrt','mroot','mtext','mtable','mtr','mtd','mfenced','munder','mover','munderover']);function clean(node){if(node.nodeType===3)return esc(node.nodeValue);if(node.nodeType!==1||!allowed.has(node.localName))return '';let attributes=node.localName==='math'&&node.getAttribute('display')==='block'?' display="block"':'';if(node.localName==='mfenced')for(const name of ['open','close','separators']){const value=node.getAttribute(name);if(value!==null&&/^[()[\]{}|,;:\s]*$/.test(value))attributes+=` ${name}="${value}"`}return `<${node.localName}${attributes}>${Array.from(node.childNodes,clean).join('')}</${node.localName}>`}let output='',position=0;for(const match of text.matchAll(/<math(?:\s[^>]*)?>[\s\S]*?<\/math>/gi)){output+=esc(text.slice(position,match.index));const xml=new DOMParser().parseFromString(match[0],'application/xml');output+=xml.querySelector('parsererror')?esc(match[0]):clean(xml.documentElement);position=match.index+match[0].length}return output+esc(text.slice(position))}
function syncLocalExercises(){for(let i=EXERCISES.length-1;i>=0;i--)if(EXERCISES[i].localImported)EXERCISES.splice(i,1);const ids=new Set(EXERCISES.map(item=>item.id));for(const exam of localExams)for(const exercise of exam.exercises)if(exercise.needsReview===false&&reviewErrors(exam,exercise,TOPICS,BLOCKS).length===0&&!ids.has(exercise.id)){EXERCISES.push(toPracticeExercise(exam,exercise));ids.add(exercise.id)}}
function loadLocalExams(){if(!isTauri())return;try{const stored=localStorage.getItem(LIBRARY_KEY);if(!stored)return;const parsed=JSON.parse(stored);const hashes=new Set();const ids=new Set();if(!Array.isArray(parsed)||parsed.some(exam=>{if(!isRecord(exam)||typeof exam.hash!=='string'||!/^[a-f0-9]{64}$/.test(exam.hash)||hashes.has(exam.hash)||typeof exam.fileName!=='string'||!SUBJECTS.some(subject=>subject.id===exam.subject)||!Number.isInteger(exam.pageCount)||exam.pageCount<1||!Array.isArray(exam.exercises))return true;hashes.add(exam.hash);return exam.exercises.some(item=>{if(!isRecord(item)||typeof item.id!=='string'||!item.id.startsWith(`local-${exam.hash}-`)||ids.has(item.id)||typeof item.needsReview!=='boolean')return true;ids.add(item.id);return false})}))throw new Error('La biblioteca guardada no tiene un formato válido.');localExams=parsed;syncLocalExercises()}catch(error){localExams=[];console.error('No se pudo leer la biblioteca de exámenes:',error);localExamError='No se pudo abrir la biblioteca de exámenes. No se modificarán sus datos.'}}
function saveLocalExams(){try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(localExams));syncLocalExercises();return true}catch(error){console.error('No se pudo guardar la biblioteca de exámenes:',error);examImportState={busy:false,error:true,message:'No se pudieron guardar los cambios. Comprueba el espacio disponible.'};return false}}
function currentLocalExam(){return localExams.find(exam=>exam.hash===selectedLocalExam)}
function currentLocalExercise(){return currentLocalExam()?.exercises.find(exercise=>exercise.id===selectedLocalExercise)}
function deleteEmptyLocalDrafts(){const exam=currentLocalExam();if(!exam||examImportState.busy||localExamError)return;const drafts=emptyManualDrafts(exam,state.results);if(!drafts.length||!confirm(`¿Eliminar ${drafts.length} borrador(es) manual(es) vacío(s)? No se borrarán ejercicios con captura, revisados ni con progreso.`))return;const previous=exam.exercises;const ids=new Set(drafts.map(item=>item.id));exam.exercises=previous.filter(item=>!ids.has(item.id));if(saveLocalExams()){if(ids.has(selectedLocalExercise))selectedLocalExercise=exam.exercises[0]?.id||'';examImportState={busy:false,error:false,message:`${drafts.length} borrador(es) vacío(s) eliminado(s).`}}else exam.exercises=previous;render()}
async function deleteLocalExam(){const exam=currentLocalExam();if(!exam||examImportState.busy||localExamError)return;if(!confirm(`¿Eliminar "${exam.fileName}"? Se borrarán su PDF local, sus ejercicios y el progreso de esos ejercicios. Esta acción no se puede deshacer.`))return;localExamDeleting=true;examImportState={busy:true,error:false,message:'Eliminando examen…'};render();try{const {removePdf}=await import('./exams/pdf-storage.js');const updated=await deleteExamData(exam,localExams,state,localStorage,KEY,removePdf);localExams=updated.exams;state=updated.state;syncLocalExercises();selectedLocalExam='';selectedLocalExercise='';examImportState={busy:false,error:false,message:'Examen, ejercicios y progreso asociados eliminados.'}}catch(error){console.error('No se pudo eliminar el examen:',error);if(error instanceof AggregateError)localExamError='No se pudieron restaurar todos los datos tras el error. Reinicia la aplicación y comprueba la biblioteca y el progreso antes de continuar.';examImportState={busy:false,error:true,message:`No se pudo eliminar el examen: ${error instanceof Error?error.message:String(error)}`}}finally{localExamDeleting=false;render()}}
function viewLocalExams(){if(!isTauri())return '<section class="card empty">La carga de PDF está disponible en escritorio.</section>';return `${header()}<h2 style="margin-top:18px">Cargar exámenes</h2>${libraryView({exams:localExams,selectedExam:selectedLocalExam,selectedExercise:selectedLocalExercise,subjects:SUBJECTS,blocks:BLOCKS,topics:TOPICS,subject:currentSubject().id,status:examImportState,storageError:localExamError,results:state.results})}`}
function localPdfProgress(page,total,ocr){examImportState.message=`${ocr?'Reconociendo texto':'Analizando'} · página ${page} de ${total}…`;if(state.view==='cargar-examenes')render()}
function finishLocalDetection(exam,result){const {additions,attachments}=mergeDetectedExercises(exam,result.exercises);const previousNeedsOcr=exam.needsOcr;const previousUsedOcr=exam.usedOcr;const previousCaptures=attachments.map(({exercise})=>({exercise,hasCapture:Object.hasOwn(exercise,'capture'),capture:exercise.capture}));for(const {exercise,capture} of attachments)exercise.capture=capture;exam.exercises.push(...additions);exam.needsOcr=result.needsOcr;exam.usedOcr=result.usedOcr;if(!saveLocalExams()){exam.exercises.splice(exam.exercises.length-additions.length,additions.length);for(const previous of previousCaptures){if(previous.hasCapture)previous.exercise.capture=previous.capture;else delete previous.exercise.capture}exam.needsOcr=previousNeedsOcr;exam.usedOcr=previousUsedOcr;render();return}selectedLocalExam=exam.hash;selectedLocalExercise=attachments[0]?.exercise.id||additions[0]?.id||exam.exercises[0]?.id||'';const warning=result.warnings.length?` ${result.warnings.join(' ')}`:'';examImportState={busy:false,error:!!result.warnings.length,message:`${additions.length+attachments.length} capturas nuevas detectadas. Se conservan las revisiones existentes. Comprueba los recortes antes de añadirlos.${warning}`};render()}
async function importLocalPdf(form){const data=new FormData(form);const file=data.get('pdf');const subject=data.get('subject');const year=Number(data.get('year'));const session=data.get('session');const source=String(data.get('source')||'').trim();if(!(file instanceof File)||!file.size||!file.name.toLowerCase().endsWith('.pdf')||!SUBJECTS.some(item=>item.id===subject)||!Number.isInteger(year)||year<1900||year>2100||!['ordinaria','extraordinaria'].includes(session)||!source){examImportState={busy:false,error:true,message:'Selecciona un PDF e indica asignatura, año, convocatoria y fuente.'};render();return}examImportState={busy:true,error:false,message:'Abriendo el PDF…'};render();try{const {inspectPdf}=await import('./exams/pdf-import.js');const result=await inspectPdf(file,localPdfProgress);const duplicate=localExams.find(exam=>exam.hash===result.hash);if(duplicate){finishLocalDetection(duplicate,result);return}examImportState.message='Guardando el examen en este equipo…';if(state.view==='cargar-examenes')render();const {savePdf}=await import('./exams/pdf-storage.js');await savePdf(result.hash,result.bytes);const exam={hash:result.hash,fileName:file.name,subject,year,session,source,pageCount:result.pageCount,needsOcr:result.needsOcr,usedOcr:result.usedOcr,exercises:mergeDetectedExercises({hash:result.hash,exercises:[]},result.exercises).additions};localExams.push(exam);if(!saveLocalExams()){localExams.pop();render();return}selectedLocalExam=exam.hash;selectedLocalExercise=exam.exercises[0]?.id||'';const warning=result.warnings.length?` ${result.warnings.join(' ')}`:'';examImportState={busy:false,error:!!result.warnings.length,message:`PDF cargado: ${exam.exercises.length} capturas pendientes de revisión. Comprueba cada recorte antes de añadirlo.${warning}`};render()}catch(error){console.error('No se pudo cargar el PDF:',error);examImportState={busy:false,error:true,message:`No se pudo cargar el PDF: ${error instanceof Error?error.message:String(error)}`};render()}}
async function redetectLocalPdf(exam){examImportState={busy:true,error:false,message:'Abriendo el PDF guardado…'};render();try{const [{readPdf},{inspectPdf}]=await Promise.all([import('./exams/pdf-storage.js'),import('./exams/pdf-import.js')]);const bytes=await readPdf(exam.hash);const result=await inspectPdf(new File([bytes],exam.fileName,{type:'application/pdf'}),localPdfProgress);if(result.hash!==exam.hash)throw new Error('El PDF guardado no coincide con el examen.');finishLocalDetection(exam,result)}catch(error){console.error('No se pudo volver a analizar el PDF:',error);examImportState={busy:false,error:true,message:`No se pudo volver a analizar el PDF: ${error instanceof Error?error.message:String(error)}`};render()}}
async function previewLocalPdf(full=false){const exam=currentLocalExam();const exercise=currentLocalExercise();const canvas=document.getElementById('exam-pdf-canvas');const status=document.getElementById('exam-preview-status');if(!exam||!exercise||!canvas||!status)return;const request=++previewRequest;status.textContent='Cargando página…';try{const [{readPdf},pdf]=await Promise.all([import('./exams/pdf-storage.js'),import('./exams/pdf-import.js')]);const bytes=await readPdf(exam.hash);if(request!==previewRequest||!canvas.isConnected)return;const temporary=document.createElement('canvas');if(exercise.capture&&!full)await pdf.drawPdfCapture(bytes,Number(exercise.pageNumber),exercise.capture,temporary);else await pdf.drawPdfPage(bytes,Number(exercise.pageNumber),temporary);if(request===previewRequest&&canvas.isConnected){canvas.width=temporary.width;canvas.height=temporary.height;canvas.getContext('2d').drawImage(temporary,0,0);status.textContent=exercise.capture&&!full?'Captura cargada.':'Página original cargada.'}}catch(error){if(request!==previewRequest||!canvas.isConnected)return;console.error('No se pudo mostrar el PDF:',error);status.textContent=`No se pudo mostrar la página: ${error instanceof Error?error.message:String(error)}`;status.setAttribute('role','alert')}}
async function displayLocalCapture(canvas){const exam=localExams.find(item=>item.exercises.some(exercise=>exercise.id===canvas.dataset.capture));const exercise=exam?.exercises.find(item=>item.id===canvas.dataset.capture);const status=canvas.parentElement.querySelector('[data-capture-status]');if(!exercise||!status)return;try{const [{readPdf},{drawPdfCapture}]=await Promise.all([import('./exams/pdf-storage.js'),import('./exams/pdf-import.js')]);const bytes=await readPdf(exam.hash);const temporary=document.createElement('canvas');await drawPdfCapture(bytes,Number(exercise.pageNumber),exercise.capture,temporary);if(!canvas.isConnected)return;canvas.width=temporary.width;canvas.height=temporary.height;canvas.getContext('2d').drawImage(temporary,0,0);status.textContent=''}catch(error){if(!canvas.isConnected)return;console.error('No se pudo mostrar la captura:',error);status.setAttribute('role','alert');status.textContent=`No se pudo mostrar la captura: ${error instanceof Error?error.message:String(error)}`}}
function topic(id){return TOPICS.find(t=>t.id===id)}
function progressTopic(id){const ex=EXERCISES.filter(e=>e.topic===id);const done=ex.filter(e=>state.results[e.id]==='ok').length;return Math.round(((state.read[id]?1:0)+done)/(ex.length+1)*100)}
function currentSubject(){return SUBJECTS.find(x=>x.id===state.subject)||SUBJECTS[0]}
function subjectBlocks(){return BLOCKS.filter(b=>b.subject===currentSubject().id)}
function currentBlock(){return subjectBlocks().find(b=>b.id===state.block)||subjectBlocks()[0]}
function blockTopics(id){return TOPICS.filter(t=>t.block===(id||currentBlock().id))}
function blockProgress(id){const ts=blockTopics(id);return Math.round(ts.reduce((a,t)=>a+progressTopic(t.id),0)/ts.length)}
function overall(){return Math.round(TOPICS.reduce((a,t)=>a+progressTopic(t.id),0)/TOPICS.length)}
function filtered(){return EXERCISES.filter(e=>{const t=topic(e.topic);const block=BLOCKS.find(b=>b.id===t?.block);return block?.subject===currentSubject().id&&(state.practiceMode==='mezclados'||(t.block===currentBlock().id&&(state.topic==='todos'||e.topic===state.topic)))&&(state.level==='Todos'||e.level===state.level)&&(state.origin==='Todos'||(state.origin==='App'?!e.imported:e.imported))})}
function currentExercise(){const list=filtered();return list.find(e=>e.id===state.exercise)||list[0]}
function formatKey(format){return `${format.subject}-${format.year}-${format.session}`}
function availableFormats(){return REAL_EXAM_FORMATS.filter(format=>format.subject===currentSubject().id)}
function selectedFormat(){return availableFormats().find(format=>formatKey(format)===state.examChoice)}
function validExamSelection(format,ids){return !!format&&Array.isArray(ids)&&new Set(ids).size===ids.length&&format.groups.every(group=>group.exerciseIds.filter(id=>ids.includes(id)).length===group.choose)&&ids.every(id=>format.groups.some(group=>group.exerciseIds.includes(id))&&EXERCISES.some(exercise=>exercise.imported&&exercise.id===id))}
function startExam(){const format=selectedFormat();if(!validExamSelection(format,state.examSelected))return false;state.examSession={ids:[...state.examSelected],index:0,subject:format.subject,year:format.year,session:format.session,deadline:Date.now()+90*60*1000,finished:false};save();return true}
function examTimeRemaining(session){return Math.max(0,Math.ceil((session.deadline-Date.now())/1000))}
function formatExamTime(seconds){return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`}
function finishExpiredExam(){if(state.examSession&&!state.examSession.finished&&examTimeRemaining(state.examSession)===0){state.examSession.finished=true;save();return true}return false}
function viewExamSetup(){const formats=availableFormats();const format=selectedFormat();return `<section class="card"><h3>Examen completo</h3>${formats.length?`<label class="small">Convocatoria<select id="examFormat"><option value="">Elige una convocatoria</option>${formats.map(item=>`<option value="${formatKey(item)}" ${state.examChoice===formatKey(item)?'selected':''}>${item.year} · ${item.session}</option>`).join('')}</select></label>${format?`${format.groups.map(group=>`<fieldset class="exam-group"><legend>${esc(group.label)} · elige ${group.choose}</legend>${group.exerciseIds.map(id=>{const e=EXERCISES.find(item=>item.id===id);return e?`<label class="exam-option"><input type="checkbox" data-exam-select="${id}" ${state.examSelected.includes(id)?'checked':''}> ${esc(e.title)} · ${esc(e.points)} puntos</label>`:''}).join('')}</fieldset>`).join('')}<button class="btn primary" data-exam-start ${validExamSelection(format,state.examSelected)?'':'disabled'}>Empezar examen de 90 minutos</button>`:''}`:'<p>No hay exámenes con formato revisado para esta asignatura.</p>'}</section>`}
function viewExamSession(){const session=state.examSession;const items=session.ids.map(id=>EXERCISES.find(e=>e.id===id&&e.imported)).filter(Boolean);if(items.length!==session.ids.length)return `<section class="card"><p>No se encuentran todos los ejercicios de este examen en el contenido instalado.</p><button class="btn" data-exam-close>Salir del examen</button></section>`;if(session.finished)return `<section class="card"><h2>Corrección · ${esc(session.year)} ${esc(session.session)}</h2><p>Compara tus respuestas y marca cada ejercicio.</p></section>${items.map(e=>`<section class="card"><h3>${esc(e.title)} · ${esc(e.points)} puntos</h3><div class="exercise">${renderExamText(e.prompt)}</div><div class="solution"><b>Solución paso a paso</b>\n${renderExamText(e.solution)}</div><div class="actions"><button class="btn" data-exam-result="${e.id}" data-result-value="bad">He fallado</button><button class="btn primary" data-exam-result="${e.id}" data-result-value="ok">Lo he acertado</button></div><p class="small">${state.results[e.id]==='ok'?'Marcado como acertado':state.results[e.id]==='bad'?'Marcado para repasar':'Sin corregir'}</p></section>`).join('')}<button class="btn" data-exam-close>Salir de la corrección</button>`;const index=Math.max(0,Math.min(session.index,items.length-1));const e=items[index];return `<section class="card"><div class="row"><h2>Examen · ${esc(session.year)} ${esc(session.session)}</h2><b id="examTimer" aria-label="Tiempo restante">${formatExamTime(examTimeRemaining(session))}</b></div><p class="small">Ejercicio ${index+1} de ${items.length}. La solución estará disponible al finalizar.</p><h3>${esc(e.title)} · ${esc(e.points)} puntos</h3><div class="exercise">${renderExamText(e.prompt)}</div>${/^exam-crops\/[a-zA-Z0-9._-]+\.png$/.test(e.statementImage)?`<a href="./${e.statementImage}" target="_blank" rel="noopener">Ver página original</a>`:''}<div class="actions"><button class="btn" data-exam-step="-1" ${index===0?'disabled':''}>Anterior</button><button class="btn" data-exam-step="1" ${index===items.length-1?'disabled':''}>Siguiente</button></div><button class="btn primary" data-exam-finish>Finalizar y corregir</button></section>`}
function subjectTabs(){return `<div class="subject-tabs" role="group" aria-label="Elige asignatura">${SUBJECTS.map(x=>`<button class="subject-tab ${x.id===currentSubject().id?'active':''}" data-subject="${x.id}" aria-pressed="${x.id===currentSubject().id}"><span class="symbol" aria-hidden="true">${x.symbol}</span><span>${x.title}<small>${x.desc}</small></span></button>`).join('')}</div>`}
function header(){const p=overall();const b=currentBlock();const activeTheme=resolvedTheme();return `<div class="top"><div><div class="subject-pill"><span class="symbol" aria-hidden="true">${currentSubject().symbol}</span>${currentSubject().title}</div><div class="kicker">PAU Andalucía</div><div class="title">${b.title}</div><div class="sub">${b.desc} ${b.weight}.</div></div><div class="top-actions"><button type="button" class="btn theme-toggle" data-theme-toggle aria-label="Cambiar a modo ${activeTheme==='dark'?'claro':'oscuro'}" title="Cambiar a modo ${activeTheme==='dark'?'claro':'oscuro'}"><span class="theme-icon" aria-hidden="true">${activeTheme==='dark'?'☀':'☾'}</span><span class="theme-label">${activeTheme==='dark'?'Claro':'Oscuro'}</span></button><div class="ring" role="img" aria-label="Progreso total ${p}%" style="background:conic-gradient(var(--accent) 0 ${p}%,var(--line) ${p}% 100%)"><span>${p}%</span></div></div></div>`}
function nav(){const items=[['inicio','Inicio','⌂'],['teoria','Teoría','≡'],['ejercicios','Ejercicios','✎'],['repaso','Repaso','↺'],['progreso','Progreso','%']];if(isTauri())items.push(['cargar-examenes','Cargar exámenes','⇧']);return `<nav class="nav" aria-label="Navegación principal">${items.map(([v,l,icon])=>`<button class="${state.view===v?'active':''}" data-view="${v}" ${state.view===v?'aria-current="page"':''}><span class="nav-symbol" aria-hidden="true">${icon}</span><span>${l}</span></button>`).join('')}</nav>`}
function viewInicio(){const failed=EXERCISES.filter(e=>state.results[e.id]==='bad').length;const ok=EXERCISES.filter(e=>state.results[e.id]==='ok').length;const topics=blockTopics();const next=topics.find(t=>progressTopic(t.id)<100)||topics[0];return `${header()}
<h2 style="margin-top:18px">Elige asignatura</h2>${subjectTabs()}<h2>Elige bloque</h2><div class="block-grid">${subjectBlocks().map(b=>`<button type="button" class="block-card ${b.id===currentBlock().id?'active':''}" data-block="${b.id}" aria-pressed="${b.id===currentBlock().id}"><span class="num">${b.weight.toUpperCase()} · ${blockProgress(b.id)}%</span><h3>${b.title}</h3><p>${b.desc}</p><div class="bar"><i style="width:${blockProgress(b.id)}%"></i></div></button>`).join('')}</div>
<section class="card hero"><div class="kicker" style="color:#fbbf24">Ruta de hoy · ${currentBlock().title}</div><h2>${next.title}</h2><div class="small">Lee la teoría, haz 3 ejercicios y repasa los fallos. Sesión objetivo: 20–25 minutos.</div><div class="bar"><i style="width:${progressTopic(next.id)}%"></i></div><button class="btn warn" data-open-topic="${next.id}">Empezar tema</button></section>
<div class="stats"><div class="stat"><b>${ok}</b><span>acertados</span></div><div class="stat"><b>${failed}</b><span>por repasar</span></div><div class="stat"><b>${Object.keys(state.read).filter(k=>state.read[k]).length}/${TOPICS.length}</b><span>teorías leídas</span></div></div>
<h2 style="margin-top:18px">Temas de ${currentBlock().title}</h2><div class="grid">${topics.map(t=>`<button class="topic" data-open-topic="${t.id}"><span class="num">TEMA ${t.num} · ${progressTopic(t.id)}%</span><h3>${t.title}</h3><p>${t.desc}</p><div class="bar"><i style="width:${progressTopic(t.id)}%"></i></div></button>`).join('')}</div>`}
function viewTeoria(){const topics=blockTopics();const t=topics.find(x=>x.id===state.topic)||topics[0];state.topic=t.id;const ex=THEORY_EXAMPLES[t.id];const check=THEORY_CHECKS[t.id];return `${header()}<h2 style="margin-top:18px">Teoría</h2><div class="grid">${topics.map(x=>`<button class="topic ${x.id===t.id?'active':''}" data-topic="${x.id}"><span class="num">TEMA ${x.num} · ${progressTopic(x.id)}%</span><h3>${x.title}</h3><p>${x.desc}</p>${state.read[x.id]?'<span class="badge ok">Leída</span>':''}</button>`).join('')}</div>
<section class="card theory-head"><span class="kicker">${currentBlock().title} · Tema ${t.num}</span><h2>${t.title}</h2><div class="key-idea"><span class="mark">!</span><div><b>Idea clave</b><br>${t.idea}</div></div>
<h3 class="section-title"><span>1</span>Fórmulas que debes dominar</h3>${formulaSection(t)}
${t.id==='integrales'?INTEGRAL_GUIDE:''}<h3 class="section-title"><span>2</span>Método paso a paso</h3><div class="method">${t.method.map((step,i)=>`<div class="method-step"><span class="dot">${i+1}</span><p>${step}</p></div>`).join('')}</div>
<h3 class="section-title"><span>3</span>Ejemplo guiado</h3><div class="example-box"><b>${ex.title}</b>${ex.steps.map(step=>`<div class="example-step">${step}</div>`).join('')}<div class="result-box"><div class="small" style="color:#d7f3ee">Resultado</div>${ex.result}</div></div>
<h3 class="section-title"><span>4</span>Errores que cuestan puntos</h3><div class="error-grid">${t.errors.map(e=>`<div class="error-card">${e}</div>`).join('')}</div>
<h3 class="section-title"><span>5</span>Comprueba si lo tienes</h3><div class="check-box"><b>Mini-test</b><p>${check.q}</p><button class="btn" data-check="1">${state.showCheck?'Ocultar respuesta':'Ver respuesta'}</button>${state.showCheck?`<div class="solution">${check.a}</div>`:''}</div>
<div class="actions"><button class="btn ${state.read[t.id]?'':'primary'}" data-read="${t.id}">${state.read[t.id]?'Teoría marcada como leída':'Marcar teoría como leída'}</button><button class="btn warn" data-practice="${t.id}">Practicar este tema</button></div></section>`}
function exerciseCard(e){const result=state.results[e.id];const rich=RICH_EXERCISES[e.id]||{};const topicLabel=state.practiceMode==='mezclados'&&!state.showSolution?'Tema oculto':topic(e.topic).title;const source=e.imported?`<p class="small">${esc(e.source)}${e.points?` · ${esc(e.points)} puntos`:''}</p>`:'';if(e.localImported&&e.capture){const resultButtons='<div class="actions"><button class="btn" data-result="bad">He fallado</button><button class="btn primary" data-result="ok">Lo he acertado</button></div>';return `<section class="card"><div class="row"><div><span class="kicker">${topicLabel} · ${e.level}</span><h2>${esc(e.title)}</h2>${source}</div>${result?`<span class="badge ${result==='ok'?'ok':'bad'}">${result==='ok'?'Acertado':'A repasar'}</span>`:''}</div><div class="exam-preview"><p class="small" data-capture-status role="status">Cargando captura…</p><canvas data-capture="${escAttr(e.id)}" aria-label="Captura del ejercicio"></canvas></div><button class="btn" data-local-original="${escAttr(e.id)}">Ver PDF original</button>${e.solution?`<div class="actions"><button class="btn primary" data-solution="1">${state.showSolution?'Ocultar solución':'Ver solución'}</button></div>${state.showSolution?`<div class="solution"><b>Solución</b>${renderExamText(e.solution)}</div>${resultButtons}`:''}`:`<p class="small">Este ejercicio no tiene solución añadida.</p>${resultButtons}`}</section>`}const image=e.localImported?`<button class="btn" data-local-original="${escAttr(e.id)}">Ver PDF original</button>`:e.imported&&/^exam-crops\/[a-zA-Z0-9._-]+\.png$/.test(e.statementImage)?`<a href="./${e.statementImage}" target="_blank" rel="noopener">Ver página original</a>`:'';return `<section class="card"><div class="row"><div><span class="kicker">${topicLabel} · ${e.level}</span><h2>${esc(e.title)}</h2>${source}</div>${result?`<span class="badge ${result==='ok'?'ok':'bad'}">${result==='ok'?'Acertado':'A repasar'}</span>`:''}</div><div class="exercise">${rich.prompt||(e.imported?renderExamText(e.prompt):esc(e.prompt))}</div>${image}<div class="actions"><button class="btn" data-hint="1">${state.showHint?'Ocultar pista':'Pista'}</button><button class="btn primary" data-solution="1">${state.showSolution?'Ocultar solución':'Ver solución'}</button></div>${state.showHint?`<div class="hint"><b>Pista:</b> ${e.imported?renderExamText(e.hint):esc(e.hint)}</div>`:''}${state.showSolution?`<div class="solution"><b>Solución paso a paso</b>${rich.solution||(e.imported?renderExamText(e.solution):esc(e.solution))}</div><div class="actions"><button class="btn" data-result="bad">He fallado</button><button class="btn primary" data-result="ok">Lo he acertado</button></div>`:''}</section>`}
function viewEjercicios(){if(state.examSession)return `${header()}${viewExamSession()}`;const e=currentExercise();return `${header()}<h2 style="margin-top:18px">Ejercicios</h2>${subjectTabs()}<label class="small">Modo<select id="modeFilter"><option value="tema" ${state.practiceMode==='tema'?'selected':''}>Por tema</option><option value="mezclados" ${state.practiceMode==='mezclados'?'selected':''}>Mezclados</option><option value="examen" ${state.practiceMode==='examen'?'selected':''}>Examen completo</option></select></label>${state.practiceMode==='examen'?viewExamSetup():`${state.practiceMode==='tema'?`<label class="small" for="blockFilter">Bloque</label><select class="block-select" id="blockFilter">${subjectBlocks().map(b=>`<option value="${b.id}" ${b.id===currentBlock().id?'selected':''}>Bloque: ${b.title}</option>`).join('')}</select>`:''}<div class="filters">${state.practiceMode==='tema'?`<label class="small">Tema<select id="topicFilter"><option value="todos">Todos los temas</option>${blockTopics().map(t=>`<option value="${t.id}" ${state.topic===t.id?'selected':''}>${t.title}</option>`).join('')}</select></label>`:''}<label class="small">Nivel<select id="levelFilter">${['Todos','Base','PAU','Examen real'].map(l=>`<option ${state.level===l?'selected':''}>${l}</option>`).join('')}</select></label><label class="small">Origen<select id="originFilter">${['Todos','App','Examen real'].map(origin=>`<option ${state.origin===origin?'selected':''}>${origin}</option>`).join('')}</select></label></div><div class="small" aria-live="polite">${filtered().length} ejercicios con este filtro. Resuélvelo en papel antes de abrir la solución.</div>${e?`${exerciseCard(e)}<div class="actions"><button class="btn" data-random="1">Ejercicio aleatorio</button><button class="btn warn" data-next="1">Siguiente ejercicio</button></div>`:'<section class="card empty">No hay ejercicios con estos filtros.</section>'}`}`}
function viewRepaso(){const failed=EXERCISES.filter(e=>state.results[e.id]==='bad');const unread=TOPICS.filter(t=>!state.read[t.id]);return `${header()}<h2 style="margin-top:18px">Repaso</h2>${failed.length?`<div class="list">${failed.map(e=>`<section class="card"><span class="kicker">${topic(e.topic).title} · ${e.level}</span><h3>${e.title}</h3><p class="sub">${esc(e.prompt)}</p><button class="btn primary" data-review="${e.id}">Rehacer ejercicio</button></section>`).join('')}</div>`:'<section class="card empty">Todavía no tienes ejercicios fallados. Cuando marques uno como fallado aparecerá aquí.</section>'}<h2>Teoría pendiente</h2>${unread.length?`<div class="grid">${unread.map(t=>`<button class="topic" data-open-topic="${t.id}"><span class="num">TEMA ${t.num}</span><h3>${t.title}</h3><p>${t.desc}</p></button>`).join('')}</div>`:'<section class="card empty">Has marcado como leída toda la teoría.</section>'}`}
function viewProgreso(){return `${header()}<h2 style="margin-top:18px">Progreso por bloque</h2>${SUBJECTS.map(sub=>`<h2 style="margin-top:20px">${sub.title}</h2>`+BLOCKS.filter(b=>b.subject===sub.id).map(b=>`<section class="card"><div class="row"><h3 style="margin:0">${b.title}</h3><b>${blockProgress(b.id)}%</b></div><div class="bar"><i style="width:${blockProgress(b.id)}%"></i></div>${blockTopics(b.id).map(t=>`<div style="margin:14px 0"><div class="row"><b>${t.title}</b><span>${progressTopic(t.id)}%</span></div><div class="bar"><i style="width:${progressTopic(t.id)}%"></i></div><div class="small">${state.read[t.id]?'Teoría leída':'Teoría pendiente'} · ${EXERCISES.filter(e=>e.topic===t.id&&state.results[e.id]==='ok').length}/${EXERCISES.filter(e=>e.topic===t.id).length} ejercicios acertados</div></div>`).join('')}</section>`).join('')).join('')}<div class="actions"><button class="btn" data-export="1">Exportar progreso</button><button class="btn" data-import-trigger="1">Importar progreso</button><button class="btn danger" data-reset="1">Reiniciar progreso</button></div><input class="progress-import-input" id="progressImport" type="file" accept="application/json,.json" aria-label="Selecciona el archivo JSON de progreso"><p class="small" role="status" aria-live="polite">${esc(importStatusMessage)}</p>`}
function render(){const contextChanged=state.view!==lastRenderedView||state.subject!==lastRenderedSubject||state.block!==lastRenderedBlock||(state.view==='teoria'&&state.topic!==lastRenderedTopic);document.body.dataset.platform=isTauri()?'desktop':'web';if(theme==='system')delete document.body.dataset.theme;else document.body.dataset.theme=theme;document.body.dataset.subject=currentSubject().id;const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=currentSubject().color;const views={inicio:viewInicio,teoria:viewTeoria,ejercicios:viewEjercicios,repaso:viewRepaso,progreso:viewProgreso,'cargar-examenes':viewLocalExams};document.getElementById('app').innerHTML=`<main class="wrap">${(views[state.view]||viewInicio)()}</main>${nav()}`;if(contextChanged)window.scrollTo(0,0);lastRenderedView=state.view;lastRenderedSubject=state.subject;lastRenderedBlock=state.block;lastRenderedTopic=state.topic;bind();if(localExamDeleting)document.querySelectorAll('button, input, select, textarea').forEach(element=>{element.disabled=true})}
function selectBlock(id){if(state.block===id)return;state.block=id;state.topic=blockTopics(id)[0].id;state.formulaGroup='Todas';save()}
async function exportProgress(){
 const content=JSON.stringify(state,null,2);
 if(isTauri()){
  try{
   const {save}=await import('@tauri-apps/plugin-dialog');
   const path=await save({defaultPath:'progreso-pau-analisis.json',filters:[{name:'Progreso PAU',extensions:['json']}]});
   if(!path)return;
   const {writeTextFile}=await import('@tauri-apps/plugin-fs');
   await writeTextFile(path,content);
   importStatusMessage='Progreso exportado correctamente.';
  }catch(error){
   console.error('No se pudo exportar el progreso:',error);
   importStatusMessage=error instanceof Error?error.message:'No se pudo exportar el progreso.';
  }
  render();
  return;
 }
 if(window.Capacitor?.isNativePlatform?.()){
  try{
   const path='progreso-pau-analisis.json';
   await Filesystem.writeFile({path,data:content,directory:Directory.Cache,encoding:Encoding.UTF8});
   const {uri}=await Filesystem.getUri({path,directory:Directory.Cache});
   await Share.share({title:'Progreso PAU',files:[uri],dialogTitle:'Guardar progreso'});
   importStatusMessage='Progreso preparado para compartir o guardar.';
  }catch(error){
   console.error('No se pudo exportar el progreso:',error);
   importStatusMessage=error instanceof Error?error.message:'No se pudo exportar el progreso.';
  }
  render();
  return;
 }
 const blob=new Blob([content],{type:'application/json'});
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');
 a.href=url;
 a.download='progreso-pau-analisis.json';
 a.click();
 window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function importProgressText(content){
 try{
  const imported=JSON.parse(content);
  if(!confirm('Importar este progreso reemplazará el actual. ¿Quieres continuar?'))return;
  state=normalizeImportedProgress(imported);
  viewHistory.length=0;
  lastView=state.view;
  importStatusMessage='Progreso importado correctamente.';
  save();
 }catch(error){
  console.error('No se pudo importar el progreso:',error);
  importStatusMessage=error instanceof Error?error.message:'No se pudo leer el archivo de progreso.';
  render();
 }
}
async function importDesktopProgress(){
 try{
  const {open}=await import('@tauri-apps/plugin-dialog');
  const path=await open({multiple:false,filters:[{name:'Progreso PAU',extensions:['json']}]});
  if(typeof path!=='string')return;
  const {readTextFile}=await import('@tauri-apps/plugin-fs');
  importProgressText(await readTextFile(path));
 }catch(error){
  console.error('No se pudo importar el progreso:',error);
  importStatusMessage=error instanceof Error?error.message:'No se pudo leer el archivo de progreso.';
  render();
 }
}
function bind(){
 document.querySelectorAll('[data-theme-toggle]').forEach(b=>b.onclick=toggleTheme);
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{state.view=b.dataset.view;state.showHint=false;state.showSolution=false;save()});
 document.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>{state.topic=b.dataset.topic;state.showCheck=false;save()});
 document.querySelectorAll('[data-formula-group]').forEach(b=>b.onclick=()=>{state.formulaGroup=b.dataset.formulaGroup;save()});
 const fs=document.getElementById('formulaSearch');if(fs)fs.oninput=()=>{const q=fs.value.trim().toLowerCase();let shown=0;document.querySelectorAll('[data-formula-row]').forEach(row=>{const ok=!q||row.dataset.search.includes(q);row.style.display=ok?'':'none';if(ok)shown++});document.querySelectorAll('.formula-group-title').forEach(h=>h.style.display=q?'none':'');const empty=document.getElementById('formulaEmpty');if(empty)empty.style.display=shown?'none':'block'};
 document.querySelectorAll('[data-check]').forEach(b=>b.onclick=()=>{state.showCheck=!state.showCheck;save()});
 document.querySelectorAll('.subject-tabs [data-subject]').forEach(b=>b.onclick=()=>{state.subject=b.dataset.subject;state.block=subjectBlocks()[0].id;state.topic=blockTopics(state.block)[0].id;state.formulaGroup='Todas';save()});
 document.querySelectorAll('[data-block]').forEach(b=>{
  const select=()=>selectBlock(b.dataset.block);
  b.addEventListener('pointerup',event=>{if(event.isPrimary)select()});
  b.addEventListener('click',select);
 });
 const bf=document.getElementById('blockFilter');if(bf)bf.onchange=()=>{state.block=bf.value;state.topic='todos';state.exercise=filtered()[0]?.id;state.showHint=false;state.showSolution=false;save()};
 document.querySelectorAll('[data-open-topic]').forEach(b=>b.onclick=event=>{event.stopPropagation();state.topic=b.dataset.openTopic;state.block=topic(state.topic).block;state.subject=BLOCKS.find(b=>b.id===state.block).subject;state.view='teoria';save()});
 document.querySelectorAll('[data-read]').forEach(b=>b.onclick=()=>{state.read[b.dataset.read]=!state.read[b.dataset.read];save()});
 document.querySelectorAll('[data-practice]').forEach(b=>b.onclick=()=>{state.topic=b.dataset.practice;state.level='Todos';state.origin='Todos';state.practiceMode='tema';state.view='ejercicios';state.exercise=EXERCISES.find(e=>e.topic===state.topic)?.id;state.showHint=false;state.showSolution=false;save()});
 const tf=document.getElementById('topicFilter');if(tf)tf.onchange=()=>{state.topic=tf.value;state.exercise=filtered()[0]?.id;state.showHint=false;state.showSolution=false;save()};
 const lf=document.getElementById('levelFilter');if(lf)lf.onchange=()=>{state.level=lf.value;state.exercise=filtered()[0]?.id;state.showHint=false;state.showSolution=false;save()};
 const of=document.getElementById('originFilter');if(of)of.onchange=()=>{state.origin=of.value;state.exercise=filtered()[0]?.id;state.showHint=false;state.showSolution=false;save()};
 const mf=document.getElementById('modeFilter');if(mf)mf.onchange=()=>{state.practiceMode=mf.value;state.exercise=filtered()[0]?.id;state.showHint=false;state.showSolution=false;save()};
 const ef=document.getElementById('examFormat');if(ef)ef.onchange=()=>{state.examChoice=ef.value;state.examSelected=[];save()};
 document.querySelectorAll('[data-exam-select]').forEach(input=>input.onchange=()=>{const id=input.dataset.examSelect;state.examSelected=input.checked?[...state.examSelected,id]:state.examSelected.filter(item=>item!==id);save()});
 document.querySelectorAll('[data-exam-start]').forEach(b=>b.onclick=()=>{startExam()});
 document.querySelectorAll('[data-exam-step]').forEach(b=>b.onclick=()=>{const session=state.examSession;session.index=Math.max(0,Math.min(session.ids.length-1,session.index+Number(b.dataset.examStep)));save()});
 document.querySelectorAll('[data-exam-finish]').forEach(b=>b.onclick=()=>{if(confirm('¿Finalizar el examen y mostrar la corrección?')){state.examSession.finished=true;save()}});
 document.querySelectorAll('[data-exam-result]').forEach(b=>b.onclick=()=>{state.results[b.dataset.examResult]=b.dataset.resultValue;save()});
 document.querySelectorAll('[data-exam-close]').forEach(b=>b.onclick=()=>{if(state.examSession.finished||confirm('¿Salir del examen sin corregir?')){state.examSession=null;state.examSelected=[];save()}});
 document.querySelectorAll('[data-hint]').forEach(b=>b.onclick=()=>{state.showHint=!state.showHint;save()});
 document.querySelectorAll('[data-solution]').forEach(b=>b.onclick=()=>{state.showSolution=!state.showSolution;save()});
 document.querySelectorAll('[data-result]').forEach(b=>b.onclick=()=>{const e=currentExercise();state.results[e.id]=b.dataset.result;save()});
 document.querySelectorAll('[data-next]').forEach(b=>b.onclick=()=>{const list=filtered();const i=list.findIndex(e=>e.id===currentExercise().id);state.exercise=list[(i+1)%list.length].id;state.showHint=false;state.showSolution=false;save()});
 document.querySelectorAll('[data-random]').forEach(b=>b.onclick=()=>{const list=filtered();state.exercise=list[Math.floor(Math.random()*list.length)].id;state.showHint=false;state.showSolution=false;save()});
 document.querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>{const e=EXERCISES.find(x=>x.id===b.dataset.review);state.topic=e.topic;state.block=topic(e.topic).block;state.subject=BLOCKS.find(b=>b.id===state.block).subject;state.level='Todos';state.origin='Todos';state.practiceMode='tema';state.exercise=e.id;state.view='ejercicios';state.showHint=false;state.showSolution=false;save()});
 document.querySelectorAll('[data-reset]').forEach(b=>b.onclick=()=>{if(confirm('¿Reiniciar todo el progreso?')){state={...DEFAULT_STATE,read:{},results:{}};viewHistory.length=0;lastView=state.view;save()}});
 document.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>{void exportProgress()});
 document.querySelectorAll('[data-import-trigger]').forEach(b=>b.onclick=()=>{if(isTauri())void importDesktopProgress();else document.getElementById('progressImport').click()});
 const examUpload=document.getElementById('exam-upload-form');if(examUpload)examUpload.onsubmit=event=>{event.preventDefault();if(!examImportState.busy&&!localExamError)void importLocalPdf(examUpload)};
 document.querySelectorAll('[data-local-exam]').forEach(button=>button.onclick=()=>{selectedLocalExam=button.dataset.localExam;selectedLocalExercise=currentLocalExam()?.exercises[0]?.id||'';render()});
 document.querySelectorAll('[data-local-exercise]').forEach(button=>button.onclick=()=>{selectedLocalExercise=button.dataset.localExercise;render()});
 document.querySelectorAll('[data-local-original]').forEach(button=>button.onclick=()=>{const exam=localExams.find(item=>item.exercises.some(exercise=>exercise.id===button.dataset.localOriginal));if(!exam)return;selectedLocalExam=exam.hash;selectedLocalExercise=button.dataset.localOriginal;state.view='cargar-examenes';save()});
 document.querySelectorAll('[data-capture]').forEach(canvas=>{void displayLocalCapture(canvas)});
 document.querySelectorAll('[data-preview-full]').forEach(button=>button.onclick=()=>{const full=button.dataset.full!=='true';button.dataset.full=String(full);button.textContent=full?'Ver captura':'Ver página completa';void previewLocalPdf(full)});
 document.querySelectorAll('[data-local-redetect]').forEach(button=>button.onclick=()=>{if(!examImportState.busy&&!localExamError)void redetectLocalPdf(currentLocalExam())});
 document.querySelectorAll('[data-local-delete-exam]').forEach(button=>button.onclick=()=>{void deleteLocalExam()});
 document.querySelectorAll('[data-local-delete-empty]').forEach(button=>button.onclick=deleteEmptyLocalDrafts);
 document.querySelectorAll('[data-local-add]').forEach(button=>button.onclick=()=>{const exam=currentLocalExam();const existing=emptyManualDrafts(exam,state.results)[0];if(existing){selectedLocalExercise=existing.id;examImportState={busy:false,error:false,message:'Ya tienes un borrador vacío; complétalo o elimínalo antes de crear otro.'};render();return}let idNumber=1;while(exam.exercises.some(item=>item.id===`local-${exam.hash}-${idNumber}`)||Object.hasOwn(state.results,`local-${exam.hash}-${idNumber}`))idNumber++;const number=Math.max(0,...exam.exercises.map(item=>Number(item.exerciseNumber)).filter(Number.isInteger))+1;const exercise={id:`local-${exam.hash}-${idNumber}`,exerciseNumber:number,pageNumber:1,points:'',statement:'',topic:'',hint:'',solution:'',finalAnswer:'',commonErrors:'',estimatedMinutes:'',solutionSource:'',needsReview:true};exam.exercises.push(exercise);if(saveLocalExams())selectedLocalExercise=exercise.id;else exam.exercises.pop();render()});
 document.querySelectorAll('[data-local-delete]').forEach(button=>button.onclick=()=>{const exam=currentLocalExam();const exercise=currentLocalExercise();if(examImportState.busy||localExamError||!exercise||!isEmptyManualDraft(exercise)||Object.hasOwn(state.results,exercise.id))return;if(!confirm('¿Eliminar este borrador vacío?'))return;const index=exam.exercises.indexOf(exercise);exam.exercises.splice(index,1);if(saveLocalExams()){selectedLocalExercise=exam.exercises[0]?.id||'';examImportState={busy:false,error:false,message:'Borrador vacío eliminado.'}}else exam.exercises.splice(index,0,exercise);render()});
 document.querySelectorAll('[data-local-edit]').forEach(button=>button.onclick=()=>{if(!confirm('El ejercicio dejará de estar disponible hasta que vuelvas a revisarlo. ¿Continuar?'))return;const exercise=currentLocalExercise();exercise.needsReview=true;if(!saveLocalExams())exercise.needsReview=false;render()});
 const reviewForm=document.getElementById('local-review-form');if(reviewForm){reviewForm.oninput=event=>{const exercise=currentLocalExercise();const field=event.target;if(!exercise||!field.name||field.name==='reviewed'||!Object.hasOwn(exercise,field.name))return;exercise[field.name]=field.value;const status=document.getElementById('local-review-status');if(!saveLocalExams()){status.setAttribute('role','alert');status.textContent=examImportState.message}else{status.setAttribute('role','status');status.textContent='Borrador guardado.'}if(field.name==='pageNumber'&&Number.isInteger(Number(field.value))&&Number(field.value)>=1&&Number(field.value)<=currentLocalExam().pageCount)void previewLocalPdf()};reviewForm.onsubmit=event=>{event.preventDefault();const exam=currentLocalExam();const exercise=currentLocalExercise();const status=document.getElementById('local-review-status');const errors=reviewErrors(exam,exercise,TOPICS,BLOCKS);if(!reviewForm.elements.reviewed.checked)errors.push('Confirma que has revisado el ejercicio con el PDF.');if(errors.length){status.setAttribute('role','alert');status.textContent=errors.join(' ');return}exercise.needsReview=false;if(!saveLocalExams()){exercise.needsReview=true;status.setAttribute('role','alert');status.textContent=examImportState.message;return}examImportState={busy:false,error:false,message:'Ejercicio revisado y añadido. Ya puedes practicarlo.'};render()};void previewLocalPdf()}
 const progressImport=document.getElementById('progressImport');
 if(progressImport)progressImport.onchange=async()=>{const file=progressImport.files?.[0];if(!file)return;try{importProgressText(await file.text())}catch(error){console.error('No se pudo importar el progreso:',error);importStatusMessage=error instanceof Error?error.message:'No se pudo leer el archivo de progreso.';render()}finally{progressImport.value=''}};
}
const isNativeApp=window.Capacitor?.isNativePlatform?.()===true;
if(isNativeApp){state.view='inicio';lastView=state.view}
loadLocalExams();
window.setInterval(()=>{if(localExamDeleting||!state.examSession||state.examSession.finished)return;if(finishExpiredExam())return;const timer=document.getElementById('examTimer');if(timer)timer.textContent=formatExamTime(examTimeRemaining(state.examSession))},1000);
render();
if(isNativeApp){App.addListener('backButton',()=>{if(state.view==='inicio'&&!viewHistory.length){void App.exitApp().catch(error=>console.error('No se pudo cerrar la app:',error));return}goBack()}).catch(error=>console.error('No se pudo activar el botón atrás:',error))}
if(import.meta.env.PROD&&!isNativeApp&&!isTauri()&&'serviceWorker' in navigator){navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(error=>console.error('No se pudo registrar el service worker:',error))}
