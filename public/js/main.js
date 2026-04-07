// Initialize syntax highlighting
hljs.highlightAll();

// Copy code function
function copyCode(button) {
    const codeBlock = button.closest('.code-block');
    const code = codeBlock.querySelector('code').textContent;
    navigator.clipboard.writeText(code).then(() => {
        button.textContent = 'Copied!';
        setTimeout(() => button.textContent = 'Copy', 2000);
    });
}

// Interactive diagram
document.querySelectorAll('.diagram-node').forEach(node => {
    node.addEventListener('click', () => {
        const infoId = node.dataset.info;
        document.querySelectorAll('.diagram-details').forEach(d => d.classList.remove('visible'));
        const detailPanel = document.getElementById('info-' + infoId);
        if (detailPanel) {
            detailPanel.classList.add('visible');
        }
    });
});

// Tutorial progress
const progressSteps = document.querySelectorAll('.progress-step');
const tutorialSteps = document.querySelectorAll('.tutorial-step');

function updateProgress() {
    const scrollPos = window.scrollY + 300;
    
    tutorialSteps.forEach((step, index) => {
        const stepTop = step.offsetTop;
        const stepBottom = stepTop + step.offsetHeight;
        
        if (scrollPos >= stepTop && scrollPos < stepBottom) {
            progressSteps.forEach((p, i) => {
                p.classList.remove('active');
                if (i < index) p.classList.add('completed');
            });
            progressSteps[index].classList.add('active');
        }
    });
}

window.addEventListener('scroll', updateProgress);
updateProgress();

// Progress step click navigation
progressSteps.forEach((step, index) => {
    step.addEventListener('click', () => {
        tutorialSteps[index].scrollIntoView({ behavior: 'smooth' });
    });
});

// BoM filters
const bomFilters = document.querySelectorAll('.bom-filter');
const bomRows = document.querySelectorAll('#bomTable tbody tr');

bomFilters.forEach(filter => {
    filter.addEventListener('click', () => {
        const category = filter.dataset.filter;
        
        bomFilters.forEach(f => f.classList.remove('active'));
        filter.classList.add('active');
        
        bomRows.forEach(row => {
            if (category === 'all' || row.dataset.category === category) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        });
    });
});

// Wiring diagram tabs
const wiringTabs = document.querySelectorAll('.wiring-tab');
const wiringPanels = document.querySelectorAll('.wiring-panel');

wiringTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const target = tab.dataset.panel;
        
        wiringTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        wiringPanels.forEach(panel => {
            panel.classList.remove('active');
            if (panel.id === target) {
                panel.classList.add('active');
            }
        });
    });
});

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
        }
    });
});

// Animate elements on scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

document.querySelectorAll('.feature-card, .download-card, .tutorial-step').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
});
