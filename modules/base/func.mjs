import { isStr, clTF2, clTF3 } from '../core.mjs';
import * as jsroot_math from './math.mjs';

// kMathFuncs - same functions in C++ and in JavaScript Math, for TMath only letters case differs like TMath::ATan2
// kMathAlias - functions which have other name in JavaScript Math
// kOwnFuncs - global functions implemented in math.mjs
// kConstants - constants defined by TFormula
const kMathFuncs = [
   'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
   'exp', 'expm1', 'log', 'log10', 'log2', 'log1p', 'pow', 'sqrt', 'cbrt', 'hypot',
   'abs', 'floor', 'ceil', 'trunc', 'min', 'max'
], kMathAlias = {
   fabs: 'abs', power: 'pow', ceilnint: 'ceil', floornint: 'floor', int: 'trunc'
}, kOwnFuncs = {
   erf: 'erf', erfc: 'erfc', tgamma: 'tgamma', lgamma: 'lgamma', round: 'round', fmod: 'fmod', exp2: 'exp2',
   sq: 'Sq', sign: 'Sign', binomial: 'Binomial'
}, kConstants = {
   e: 'E', sqrt2: 'Sqrt2', ln10: 'Ln10', loge: 'LogE', eg: 'EulerGamma',
   c: 'C', g: 'G', h: 'H', k: 'K', sigma: 'Sigma', r: 'R'
};

/** @summary Replace power operator ^ by pow() function
  * @desc Same as in the TFormula - last operator is handled first and sign before operand is not included
  * @private */
function translatePower(code) {
   code = code.replace(/\s*\^\s*/g, '^');

   // returns position of matching bracket
   const findBracket = (pos, dir) => {
      for (let depth = 0; (pos >= 0) && (pos < code.length); pos += dir) {
         if ('([])'.includes(code[pos]))
            depth += '(['.includes(code[pos]) ? dir : -dir;
         if (depth === 0)
            return pos;
      }
      return -1;
   };

   for (let p = code.lastIndexOf('^'); p > 0; p = code.lastIndexOf('^')) {
      let left = p, right = p + 1;

      if (')]'.includes(code[p - 1]))
         left = findBracket(p - 1, -1);
      if (left < 0)
         break;
      // number, variable or name of the function before brackets
      left -= code.slice(0, left).match(left === p ? /((\d+\.?\d*|\.\d+)(e[-+]?\d+)?|[\w.:]+)$/i : /[\w.:]*$/)?.[0].length ?? 0;

      right += code.slice(right).match(/^[-+]?((\d+\.?\d*|\.\d+)(e[-+]?\d+)?|[\w.:]+)?/i)[0].length;
      if ((right < code.length) && '(['.includes(code[right]))
         right = findBracket(right, 1) + 1;

      if ((left === p) || (right <= p + 1))
         break;

      code = `${code.slice(0, left)}pow(${code.slice(left, p)},${code.slice(p + 1, right)})${code.slice(right)}`;
   }

   return code;
}

/** @summary Replace C++ functions and constants by JavaScript equivalents
  * @private */
function translateFunctions(code, use_constants) {
   // first part of expression matches numbers like 1.e-5 to not mix them with the names
   return code.replace(/(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?|((?:\w+(?:::|\.))*)([a-z_]\w*)(\s*\()?/gi, (match, prefix, name, bracket) => {
      if (!name || (prefix && (prefix !== 'std::') && (prefix !== 'TMath::')))
         return match;

      const lower = name.toLowerCase(), is_tmath = prefix === 'TMath::';

      if (!bracket) {
         if (prefix)
            return match;
         if ((name === 'pi') || (name === 'PI'))
            return 'Math.PI';
         if (use_constants && (name === 'infinity'))
            return 'Infinity';
         return use_constants && Object.hasOwn(kConstants, name) ? `this.$math.${kConstants[name]}()` : match;
      }

      // upper case is allowed for old formulas like SIN(x)
      if (is_tmath || (name === lower) || (name === name.toUpperCase())) {
         const func = Object.hasOwn(kMathAlias, lower) ? kMathAlias[lower] : lower;
         if (kMathFuncs.includes(func))
            return `Math.${func}(`;
      }

      return !is_tmath && Object.hasOwn(kOwnFuncs, name) ? `this.$math.${kOwnFuncs[name]}(` : match;
   });
}

/** @summary Assign `evalPar` function for TF1 object
  * @private */

function provideEvalPar(obj, check_save) {
   obj.$math = jsroot_math;

   let _func = obj.fTitle, isformula = false, pprefix = '[';
   if (_func === 'gaus')
      _func = 'gaus(0)';
   if (isStr(obj.fFormula?.fFormula)) {
      if (obj.fFormula.fFormula.indexOf('[](double*x,double*p)') === 0) {
         isformula = true;
         pprefix = 'p[';
         _func = obj.fFormula.fFormula.slice(21);
      } else {
         _func = obj.fFormula.fFormula;
         pprefix = '[p';
      }

      if (obj.fFormula.fClingParameters && obj.fFormula.fParams) {
         obj.fFormula.fParams.forEach(pair => {
            const regex = new RegExp(`(\\[${pair.first}\\])`, 'g'),
                  parvalue = obj.fFormula.fClingParameters[pair.second];
            _func = _func.replace(regex, (parvalue < 0) ? `(${parvalue})` : parvalue);
         });
      }
   }

   if (!_func)
      return !check_save || (obj.fSave?.length > 2);

   obj.formulas?.forEach(entry => {
      _func = _func.replaceAll(entry.fName, entry.fTitle);
   });

   _func = _func.replace(/\bx\[0\]/g, 'x');
   if ((obj._typename === clTF2) || (obj._typename === clTF3))
      _func = _func.replace(/\bx\[1\]/g, 'y').replace(/\bx\[2\]/g, 'z');

   if (!isformula)
      _func = translatePower(_func);

   // constants like 'e' or 'k' only exist in TFormula, in other cases they can be name of user function
   _func = translateFunctions(_func, !isformula && isStr(obj.fFormula?.fFormula));

   _func = _func.replace(/\bxygaus\(/g, 'this.$math.gausxy(this, x, y, ')
                .replace(/\bgaus\(/g, 'this.$math.gaus(this, x, ')
                .replace(/\bgausn\(/g, 'this.$math.gausn(this, x, ')
                .replace(/\bexpo\(/g, 'this.$math.expo(this, x, ')
                .replace(/\blandau\(/g, 'this.$math.landau(this, x, ')
                .replace(/\blandaun\(/g, 'this.$math.landaun(this, x, ')
                .replace(/\b(TMath::|ROOT::Math::)/g, 'this.$math.');

   if (_func.match(/^pol[0-9]$/) && (parseInt(_func[3]) === obj.fNpar - 1)) {
      _func = '[0]';
      for (let k = 1; k < obj.fNpar; ++k)
         _func += ` + [${k}] * ` + ((k === 1) ? 'x' : `Math.pow(x,${k})`);
   }

   if (_func.match(/^chebyshev[0-9]$/) && (parseInt(_func[9]) === obj.fNpar - 1)) {
      _func = `this.$math.ChebyshevN(${obj.fNpar - 1}, x, `;
      for (let k = 0; k < obj.fNpar; ++k)
         _func += (k === 0 ? '[' : ', ') + `[${k}]`;
      _func += '])';
   }

   for (let i = 0; i < obj.fNpar; ++i)
      _func = _func.replaceAll(pprefix + i + ']', `(${obj.GetParValue(i)})`);

   if (isformula) {
      if (obj._typename === clTF3)
         obj.evalPar = new Function('x', 'y', 'z', _func).bind(obj);
      else if (obj._typename === clTF2)
         obj.evalPar = new Function('x', 'y', _func).bind(obj);
      else
         obj.evalPar = new Function('x', _func).bind(obj);
   } else if (obj._typename === clTF3)
      obj.evalPar = new Function('x', 'y', 'z', `return Number(${_func})`).bind(obj);
   else if (obj._typename === clTF2)
      obj.evalPar = new Function('x', 'y', `return Number(${_func})`).bind(obj);
   else
      obj.evalPar = new Function('x', `return Number(${_func})`).bind(obj);

   return true;
}


/** @summary Get interpolation in saved buffer
  * @desc Several checks must be done before function can be used
  * @private */
function _getTF1Save(func, x) {
   const np = func.fSave.length - 3,
         xmin = func.fSave[np + 1],
         xmax = func.fSave[np + 2],
         dx = (xmax - xmin) / np;
   if (x < xmin)
      return func.fSave[0];
   if (x > xmax)
      return func.fSave[np];

   const bin = Math.min(np - 1, Math.floor((x - xmin) / dx));
   let xlow = xmin + bin * dx,
       xup = xlow + dx,
       ylow = func.fSave[bin],
       yup = func.fSave[bin + 1];

   if (!Number.isFinite(ylow) && (bin < np - 1)) {
      xlow += dx;
      xup += dx;
      ylow = yup;
      yup = func.fSave[bin + 2];
   } else if (!Number.isFinite(yup) && (bin > 0)) {
      xup -= dx;
      xlow -= dx;
      yup = ylow;
      ylow = func.fSave[bin - 1];
   }

   return ((xup * ylow - xlow * yup) + x * (yup - ylow)) / dx;
}

/** @summary Provide TF1 value
  * @desc First try evaluate, if not possible - check saved buffer
  * @private */
function getTF1Value(func, x, skip_eval = undefined) {
   if (!func)
      return 0;

   let iserr = false;

   if (!skip_eval && !func.evalPar) {
      try {
         if (!provideEvalPar(func))
            iserr = true;
      } catch {
         iserr = true;
      }
   }

   if (func.evalPar && !iserr) {
      try {
         const res = func.evalPar(x);
         if (Number.isFinite(res))
            return res;
      } catch {
      }
   }

   const np = (func.fSave?.length ?? 0) - 3;
   return (np < 2) || (func.fSave[np + 1] === func.fSave[np + 2]) ? 0 : _getTF1Save(func, x);
}

export { provideEvalPar, getTF1Value, _getTF1Save };
