import '../style.css'
import { renderUnitPage } from '../catalog/renderHome'

const unitId = document.body.dataset.unit
if (unitId) renderUnitPage(document.querySelector<HTMLDivElement>('#app')!, unitId)
