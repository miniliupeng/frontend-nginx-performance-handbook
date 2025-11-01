// src/components/Projects.tsx
import React from 'react';
import './Projects.css';
// 引入 lodash 这样一个大型库，为后续优化做准备
// 错误的方式：全量导入
// import _ from 'lodash';

// 正确的方式：按需导入，只导入我们需要的函数
import chunk from 'lodash/chunk';

// 正确地导入图片资源，让 Vite 处理它们
import projectThumb1 from '../assets/project-1-thumb.jpg';
import projectThumb2 from '../assets/project-2-thumb.jpg';
import projectThumb3 from '../assets/project-3-thumb.jpg';
import projectThumb4 from '../assets/project-4-thumb.jpg';

// 模拟一些项目数据
const projectData = [
  { id: 1, title: 'Project One', desc: 'A short description of project one.', thumb: projectThumb1 },
  { id: 2, title: 'Project Two', desc: 'A short description of project two.', thumb: projectThumb2 },
  { id: 3, title: 'Project Three', desc: 'A short description of project three.', thumb: projectThumb3 },
  { id: 4, title: 'Project Four', desc: 'A short description of project four.', thumb: projectThumb4 },
];


const Projects: React.FC = () => {
  // 使用 lodash 的一个函数，这里我们故意进行全量导入
  const chunkedProjects = chunk(projectData, 2);

  return (
    <section id="projects" className="projects">
      <h2>My Projects</h2>
      <div className="projects-grid">
        {chunkedProjects.map((row, rowIndex) => (
          <div className="projects-row" key={rowIndex}>
            {row.map(project => (
              <div className="project-card" key={project.id}>
                <img src={project.thumb} alt={project.title} />
                <h3>{project.title}</h3>
                <p>{project.desc}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
};

export default Projects;
