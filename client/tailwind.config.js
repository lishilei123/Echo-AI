export default {
    content: ['./index.html', './src/**/*.{ts,tsx}'],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'PingFang SC', 'Microsoft YaHei', 'system-ui', 'sans-serif'],
            },
            colors: {
                echo: {
                    ink: '#111827',
                    mist: '#f6f7fb',
                    line: '#e7e9f2',
                    indigo: '#4f46e5',
                    violet: '#8b5cf6',
                },
            },
            boxShadow: {
                soft: '0 24px 80px rgba(79, 70, 229, 0.12)',
            },
        },
    },
    plugins: [],
};
