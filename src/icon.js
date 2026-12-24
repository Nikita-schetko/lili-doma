// Safari before 12.1 follows only the old name of the link, newer browsers
// follow `href`. A picture that changes needs both.
export function pointIcon(use,id){
  use.setAttribute('href','#'+id);use.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href','#'+id)
}
