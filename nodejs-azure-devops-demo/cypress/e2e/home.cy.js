describe('Home Page Test', () => {

  // ✅ PASSING TEST
  it('should load home page and verify correct text', () => {
    cy.visit('http://localhost:3000');
    cy.contains('Welcome to DevOps Cypress Demo');
  });

  // ❌ FAILING TEST – wrong text
  it('should fail when incorrect text is checked', () => {
    cy.visit('http://localhost:3000');
    cy.contains('This text does not exist'); // intentional failure
  });

  // ❌ FAILING TEST – wrong title
  it('should fail when checking wrong page title', () => {
    cy.visit('http://localhost:3000');
    cy.title().should('eq', 'Some Wrong Title'); // intentional failure
  });

  // ❌ FAILING TEST – wrong port
  it('should fail when visiting wrong URL', () => {
    cy.visit('http://localhost:4000'); // intentional failure
  });

});
