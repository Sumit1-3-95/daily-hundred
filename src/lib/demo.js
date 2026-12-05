// The shared demo account. The sign-in page has a "Try the demo" button that uses it.
export const DEMO = { email: 'demo@daily100.app', pin: '246810' };
export const isDemo = (session) => session?.user?.email?.toLowerCase() === DEMO.email;
