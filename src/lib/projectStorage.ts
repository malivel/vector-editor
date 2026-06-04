import { mkdir, writeFile, readFile, readDir } from '@tauri-apps/plugin-fs';
import { open, save } from '@tauri-apps/plugin-dialog';
import { documentDir } from '@tauri-apps/api/path';

const PROJECTS_DIR = 'VectorEngine/projects';

export interface ProjectData {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  lineAlg: 'bresenham' | 'wu';
  shapes: any[];
}

async function ensureProjectsDir(): Promise<void> {
  try {
    const docDir = await documentDir();
    const fullPath = `${docDir}/${PROJECTS_DIR}`;
    await mkdir(fullPath, { recursive: true });
  } catch (e) {
    console.warn('Directory might already exist:', e);
  }
}
import { remove } from '@tauri-apps/plugin-fs';

export async function deleteProject(projectId: string): Promise<void> {
  const projectsPath = await getProjectsPath();
  const filePath = `${projectsPath}/${projectId}.json`;
  await remove(filePath);
}

async function getProjectsPath(): Promise<string> {
  const docDir = await documentDir();
  return `${docDir}/${PROJECTS_DIR}`;
}


export async function saveProject(project: ProjectData): Promise<void> {
  try {
    // Сначала пытаемся создать папку
    await ensureProjectsDir();
    
    const projectsPath = await getProjectsPath();
    const filePath = `${projectsPath}/${project.id}.json`;
    
    console.log('💾 Saving to:', filePath); // Лог для проверки пути
    
    const jsonString = JSON.stringify(project, null, 2);
    const encoder = new TextEncoder();
    await writeFile(filePath, encoder.encode(jsonString));
    
    console.log('Save successful!');
  } catch (error) {
    console.error('CRITICAL ERROR during save:', error);
    throw error;
  }
}
export async function loadProject(projectId: string): Promise<ProjectData | null> {
  try {
    const projectsPath = await getProjectsPath();
    const filePath = `${projectsPath}/${projectId}.json`;
    const content = await readFile(filePath);
    const decoder = new TextDecoder();
    const text = decoder.decode(content);
    return JSON.parse(text);
  } catch (e) {
    console.error('Failed to load project:', e);
    return null;
  }
}

export async function loadProjectIndex(): Promise<ProjectData[]> {
  try {
    await ensureProjectsDir();
    const projectsPath = await getProjectsPath();
    const entries = await readDir(projectsPath);
    
    const projects: ProjectData[] = [];
    for (const entry of entries) {
      if (entry.name.endsWith('.json')) {
        const projectId = entry.name.replace('.json', '');
        const project = await loadProject(projectId);
        if (project) projects.push(project);
      }
    }
    
    return projects.sort((a, b) => 
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  } catch (e) {
    console.error('Failed to load project index:', e);
    return [];
  }
}

export async function saveProjectDialog(project: ProjectData): Promise<boolean> {
  const filePath = await save({
    filters: [{ name: 'VectorEngine Project', extensions: ['vep'] }]
  });
  
  if (filePath) {
    const jsonString = JSON.stringify(project, null, 2);
    const encoder = new TextEncoder();
    await writeFile(filePath, encoder.encode(jsonString));
    return true;
  }
  return false;
}


export async function loadProjectDialog(): Promise<ProjectData | null> {
  const filePath = await open({
    multiple: false,
    directory: false,
    filters: [{ name: 'VectorEngine Project', extensions: ['vep'] }]
  });
  
  if (filePath) {
    try {
      const content = await readFile(filePath);
      const decoder = new TextDecoder();
      const text = decoder.decode(content);
      return JSON.parse(text);
    } catch (e) {
      console.error('Failed to parse project file:', e);
      return null;
    }
  }
  return null;
}