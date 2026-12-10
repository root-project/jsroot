import { ObjectPainter } from '../base/ObjectPainter.mjs';
import { clTCrown, BIT } from '../core.mjs';
import { makeTranslate } from '../base/BasePainter.mjs';
import { ensureTCanvas } from '../gpad/TCanvasPainter.mjs';
import { addMoveHandler } from '../gui/utils.mjs';
import { assignContextMenu } from '../gui/menu.mjs';

const kNoEdges = BIT(9);


/**
 * @summary Painter for TEllipse / TArc / TCrown classes
 * @private
 */

class TEllipsePainter extends ObjectPainter {

   #x; // current x position
   #y; // current y position

   /** @summary Continue interactive moving */
   moveDrag(dx, dy) {
      this.#x += dx;
      this.#y += dy;
      makeTranslate(this.getG().select('path'), this.#x, this.#y);
   }

   /** @summary Finish interactive moving */
   moveEnd(not_changed) {
      if (not_changed)
         return;
      const ell = this.getObject();
      ell.fX1 = this.svgToAxis('x', this.#x);
      ell.fY1 = this.svgToAxis('y', this.#y);
      this.submitCanvExec(`SetX1(${ell.fX1});;SetY1(${ell.fY1});;Notify();;`);
   }

   /** @summary Fill specific items */
   fillContextMenuItems(menu) {
      const ell = this.getObject();
      menu.addSizeMenu('Rotation', 0, 360, 30, ell.fTheta, v => {
         ell.fTheta = v;
         this.interactiveRedraw(true, `exec:SetTheta(${v})`);
      }, 'Ellipse rotation angle');
      menu.addSizeMenu('Phi min', 0, ell.fPhimax, 30, ell.fPhimin, v => {
         ell.fPhimin = v;
         this.interactiveRedraw(true, `exec:SetPhimin(${v})`);
      }, 'Ellipse phi minimum angle');
      menu.addSizeMenu('Phi max', ell.fPhimin, 360, 30, ell.fPhimax, v => {
         ell.fPhimax = v;
         this.interactiveRedraw(true, `exec:SetPhimax(${v})`);
      }, 'Ellipse phi maximum angle');
      menu.add('R1', () => menu.input('Ellipse R1 value', ell.fR1, 'float').then(v => {
         ell.fR1 = v;
         this.interactiveRedraw(true, `exec:SetR1(${v})`);
      }));
      menu.add('R2', () => menu.input('Ellipse R2 value', ell.fR2, 'float').then(v => {
         ell.fR2 = v;
         this.interactiveRedraw(true, `exec:SetR2(${v})`);
      }));
      menu.addchk(ell.TestBit(kNoEdges), 'No edges', flag => {
         ell.SetBit(kNoEdges, flag);
         this.interactiveRedraw(true, `exec:SetNoEdges(${flag ? 1 : 0})`);
      });
   }

   /** @summary Redraw ellipse */
   redraw() {
      const ellipse = this.getObject(),
            closed_ellipse = (ellipse.fPhimin === 0) && (ellipse.fPhimax === 360),
            is_crown = (ellipse._typename === clTCrown);

      this.createAttLine({ attr: ellipse });
      this.createAttFill({ attr: ellipse });

      const g = this.createG(),
            funcs = this.getAxisToSvgFunc(),
            x = funcs.x(ellipse.fX1),
            y = funcs.y(ellipse.fY1),
            rx = is_crown && (ellipse.fR1 <= 0) ? (funcs.x(ellipse.fX1 + ellipse.fR2) - x)
                                                : (funcs.x(ellipse.fX1 + ellipse.fR1) - x),
            ry = y - funcs.y(ellipse.fY1 + ellipse.fR2),
            phi1 = ellipse.fPhimin * Math.PI / 180,
            phi2 = ellipse.fPhimax * Math.PI / 180,
            large_arc = (ellipse.fPhimax - ellipse.fPhimin >= 180) ? 1 : 0,
            no_edges = ellipse.TestBit(kNoEdges) && this.fillatt.empty();

      let path = '';

      if (is_crown && (ellipse.fR1 > 0)) {
         const ratio = ellipse.fYXRatio ?? 1, rx1 = rx, ry2 = ratio * ry,
               ry1 = ratio * (y - funcs.y(ellipse.fY1 + ellipse.fR1)),
               rx2 = funcs.x(ellipse.fX1 + ellipse.fR2) - x;

         if (closed_ellipse) {
            path = `M${-rx1},0A${rx1},${ry1},0,1,0,${rx1},0A${rx1},${ry1},0,1,0,${-rx1},0` +
                   `M${-rx2},0A${rx2},${ry2},0,1,0,${rx2},0A${rx2},${ry2},0,1,0,${-rx2},0`;
         } else {
            const dx1 = Math.round(rx1 * Math.cos(-phi1)), dy1 = Math.round(ry1 * Math.sin(-phi1)),
                  dx2 = Math.round(rx1 * Math.cos(-phi2)), dy2 = Math.round(ry1 * Math.sin(-phi2)),
                  dx3 = Math.round(rx2 * Math.cos(-phi1)), dy3 = Math.round(ry2 * Math.sin(-phi1)),
                  dx4 = Math.round(rx2 * Math.cos(-phi2)), dy4 = Math.round(ry2 * Math.sin(-phi2));

            path = `M${dx2},${dy2}A${rx1},${ry1},0,${large_arc},1,${dx1},${dy1}` +
                   `L${dx3},${dy3}A${rx2},${ry2},0,${large_arc},0,${dx4},${dy4}Z`;
         }
      } else if (ellipse.fTheta === 0) {
         if (closed_ellipse)
            path = `M${-rx},0A${rx},${ry},0,1,0,${rx},0A${rx},${ry},0,1,0,${-rx},0Z`;
         else {
            const x1 = Math.round(rx * Math.cos(-phi1)),
                  y1 = Math.round(ry * Math.sin(-phi1)),
                  x2 = Math.round(rx * Math.cos(-phi2)),
                  y2 = Math.round(ry * Math.sin(-phi2));
            path = no_edges ? 'M' : 'M0,0L';
            path += `${x1},${y1}A${rx},${ry},0,${large_arc},0,${x2},${y2}`;
            if (!no_edges)
               path += 'Z';
         }
      } else {
         const ct = Math.cos(ellipse.fTheta * Math.PI / 180),
               st = Math.sin(ellipse.fTheta * Math.PI / 180),
               np = 200,
               dphi = (phi2 - phi1) / (np - (closed_ellipse ? 0 : 1));
         let lastx = 0, lasty = 0;
         if (!closed_ellipse && !no_edges)
            path = 'M0,0';
         for (let n = 0; n < np; ++n) {
            const angle = phi1 + n * dphi,
                  dx = ellipse.fR1 * Math.cos(angle),
                  dy = ellipse.fR2 * Math.sin(angle),
                  px = funcs.x(ellipse.fX1 + dx * ct - dy * st) - x,
                  py = funcs.y(ellipse.fY1 + dx * st + dy * ct) - y;
            if (!path)
               path = `M${px},${py}`;
            else if (lastx === px)
               path += `v${py - lasty}`;
            else if (lasty === py)
               path += `h${px - lastx}`;
            else
               path += `l${px - lastx},${py - lasty}`;
            lastx = px;
            lasty = py;
         }
         if (!no_edges)
            path += 'Z';
      }

      this.#x = x;
      this.#y = y;

      makeTranslate(g.append('svg:path'), x, y).attr('d', path).call(this.lineatt.func).call(this.fillatt.func);

      assignContextMenu(this);

      addMoveHandler(this);

      return this;
   }

   /** @summary Draw TEllipse object */
   static async draw(dom, obj, opt) {
      const painter = new TEllipsePainter(dom, obj, opt);
      return ensureTCanvas(painter, false).then(() => painter.redraw());
   }

} // class TEllipsePainter

export { TEllipsePainter };
