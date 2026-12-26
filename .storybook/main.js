/** @type { import('@storybook/html-vite').StorybookConfig } */
const config = {
    stories: ['../stories/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
    framework: '@storybook/html-vite',
    staticDirs: ['./public'],
};
export default config;
